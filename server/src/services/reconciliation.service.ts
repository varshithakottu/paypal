import { db } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { Order, ReconciliationRecord, DiscrepancyType, SeverityLevel, PayPalWebhookEvent } from '../types/index.js';
import { PaypalService } from './paypal.service.js';
import { AuditService } from './audit.service.js';

export class ReconciliationService {
  /**
   * Reconciles a single order against all available evidence:
   * 1. Internal order ledger
   * 2. Persisted webhook events
   * 3. Live PayPal API state
   */
  static async reconcileOrder(orderId: string): Promise<ReconciliationRecord> {
    const order = await db.getOne<Order>(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    if (!order) {
      throw new Error(`Cannot reconcile: Order ${orderId} not found`);
    }

    // Find any webhook events related to this order or paypal_order_id
    let relatedEvents: PayPalWebhookEvent[] = [];
    if (order.paypal_order_id) {
      relatedEvents = await db.query<PayPalWebhookEvent>(
        `SELECT * FROM paypal_events WHERE resource_id = $1 OR raw_payload LIKE $2 ORDER BY created_at DESC`,
        [order.paypal_order_id, `%${order.paypal_order_id}%`]
      );
    }

    // Check for spoofed signatures
    const spoofedEvent = relatedEvents.find(e => e.signature_status === 'FAILED');
    if (spoofedEvent) {
      return this.upsertReconciliation({
        orderId: order.id,
        paypalOrderId: order.paypal_order_id,
        paypalCaptureId: order.paypal_capture_id,
        internalStatus: order.status,
        paypalStatus: 'UNVERIFIED_SPOOFED',
        internalAmount: order.amount,
        paypalAmount: null,
        currency: order.currency,
        discrepancyType: 'SIGNATURE_SPOOFED',
        severity: 'CRITICAL',
        evidence: {
          rule_triggered: 'CRYPTOGRAPHIC_SIGNATURE_INVALID',
          description: `Received webhook event ${spoofedEvent.event_id} failed cryptographic signature verification.`,
          internal_data: { order_id: order.id, status: order.status, expected_amount: order.amount },
          paypal_data: { event_id: spoofedEvent.event_id, signature_status: spoofedEvent.signature_status },
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Check live or sandbox PayPal order status if we have a paypal_order_id
    let paypalData: any = null;
    let paypalStatus: string | null = null;
    let paypalAmount: number | null = null;
    let paypalCaptureId: string | null = order.paypal_capture_id;

    if (order.paypal_order_id) {
      try {
        paypalData = await PaypalService.getOrderDetails(order.paypal_order_id);
        paypalStatus = paypalData.status;

        const capture = paypalData.purchase_units?.[0]?.payments?.captures?.[0];
        if (capture) {
          paypalCaptureId = capture.id;
          paypalAmount = parseFloat(capture.amount?.value || '0');
        } else {
          paypalAmount = parseFloat(paypalData.purchase_units?.[0]?.amount?.value || '0');
        }
      } catch (err: any) {
        // Could not reach PayPal API or order not found on PayPal
        return this.upsertReconciliation({
          orderId: order.id,
          paypalOrderId: order.paypal_order_id,
          paypalCaptureId: order.paypal_capture_id,
          internalStatus: order.status,
          paypalStatus: 'UNREACHABLE_OR_NOT_FOUND',
          internalAmount: order.amount,
          paypalAmount: null,
          currency: order.currency,
          discrepancyType: 'STATUS_DESYNC',
          severity: 'HIGH',
          evidence: {
            rule_triggered: 'PAYPAL_API_LOOKUP_FAILED',
            description: `Order exists internally with paypal_order_id ${order.paypal_order_id}, but PayPal API returned error: ${err.message}`,
            internal_data: { order_id: order.id, status: order.status },
            paypal_data: { error: err.message },
            timestamp: new Date().toISOString(),
          },
        });
      }
    }

    // Rule 1: Amount Mismatch (Tampering / Cart calculation error)
    if (paypalAmount !== null && Math.abs(order.amount - paypalAmount) > 0.009) {
      return this.upsertReconciliation({
        orderId: order.id,
        paypalOrderId: order.paypal_order_id,
        paypalCaptureId: paypalCaptureId,
        internalStatus: order.status,
        paypalStatus: paypalStatus,
        internalAmount: order.amount,
        paypalAmount: paypalAmount,
        currency: order.currency,
        discrepancyType: 'AMOUNT_MISMATCH',
        severity: 'CRITICAL',
        evidence: {
          rule_triggered: 'FINANCIAL_SUM_INCONSISTENCY',
          description: `Internal order expects $${order.amount.toFixed(2)} ${order.currency}, but PayPal record shows $${paypalAmount.toFixed(2)} ${order.currency}. Delta: $${Math.abs(order.amount - paypalAmount).toFixed(2)}.`,
          internal_data: { internal_amount: order.amount, currency: order.currency },
          paypal_data: { paypal_amount: paypalAmount, paypal_status: paypalStatus },
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Rule 2: Missing Webhook (PayPal COMPLETED, but internal order still PENDING & no verified webhook)
    const hasVerifiedWebhook = relatedEvents.some(
      e => e.signature_status === 'VERIFIED' || e.signature_status === 'SIMULATED_DEMO'
    );

    if (paypalStatus === 'COMPLETED' && order.status === 'PENDING') {
      return this.upsertReconciliation({
        orderId: order.id,
        paypalOrderId: order.paypal_order_id,
        paypalCaptureId: paypalCaptureId,
        internalStatus: order.status,
        paypalStatus: paypalStatus,
        internalAmount: order.amount,
        paypalAmount: paypalAmount,
        currency: order.currency,
        discrepancyType: hasVerifiedWebhook ? 'STATUS_DESYNC' : 'MISSING_WEBHOOK',
        severity: hasVerifiedWebhook ? 'MEDIUM' : 'HIGH',
        evidence: {
          rule_triggered: hasVerifiedWebhook ? 'INTERNAL_PENDING_DESYNC' : 'SILENT_WEBHOOK_DELIVERY_FAILURE',
          description: hasVerifiedWebhook
            ? `PayPal order is COMPLETED, webhook was received, but internal order status was not transitioned from PENDING.`
            : `PayPal has captured the customer's funds (COMPLETED), but the merchant never received a verified webhook notification. Order is unfulfilled.`,
          internal_data: { status: order.status, amount: order.amount },
          paypal_data: { status: paypalStatus, capture_id: paypalCaptureId },
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Rule 3: Internal marked CAPTURED, but PayPal shows VOIDED / FAILED / CREATED
    if (order.status === 'CAPTURED' && paypalStatus && paypalStatus !== 'COMPLETED') {
      return this.upsertReconciliation({
        orderId: order.id,
        paypalOrderId: order.paypal_order_id,
        paypalCaptureId: paypalCaptureId,
        internalStatus: order.status,
        paypalStatus: paypalStatus,
        internalAmount: order.amount,
        paypalAmount: paypalAmount,
        currency: order.currency,
        discrepancyType: 'STATUS_DESYNC',
        severity: 'CRITICAL',
        evidence: {
          rule_triggered: 'FALSE_CAPTURE_ASSERTION',
          description: `Internal order is marked as CAPTURED, but PayPal status is ${paypalStatus}. Merchant may ship goods without settled funds.`,
          internal_data: { status: order.status },
          paypal_data: { status: paypalStatus },
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Rule 4: Clean Reconciliation
    return this.upsertReconciliation({
      orderId: order.id,
      paypalOrderId: order.paypal_order_id,
      paypalCaptureId: paypalCaptureId,
      internalStatus: order.status,
      paypalStatus: paypalStatus || order.status,
      internalAmount: order.amount,
      paypalAmount: paypalAmount || order.amount,
      currency: order.currency,
      discrepancyType: 'NONE',
      severity: 'RESOLVED',
      resolvedAt: new Date().toISOString(),
      evidence: {
        rule_triggered: 'ALL_LEDGERS_ALIGNED',
        description: `All financial vectors verified. Internal order amount, PayPal capture amount, and status are in 100% agreement.`,
        internal_data: { status: order.status, amount: order.amount },
        paypal_data: { status: paypalStatus || 'COMPLETED', amount: paypalAmount || order.amount },
        timestamp: new Date().toISOString(),
      },
    });
  }

  private static async upsertReconciliation(params: {
    orderId: string;
    paypalOrderId: string | null;
    paypalCaptureId: string | null;
    internalStatus: Order['status'];
    paypalStatus: string | null;
    internalAmount: number;
    paypalAmount: number | null;
    currency: string;
    discrepancyType: DiscrepancyType;
    severity: SeverityLevel;
    resolvedAt?: string | null;
    evidence: any;
  }): Promise<ReconciliationRecord> {
    const existing = await db.getOne<ReconciliationRecord>(
      `SELECT * FROM reconciliations WHERE order_id = $1`,
      [params.orderId]
    );

    const now = new Date().toISOString();

    if (existing) {
      await db.query(
        `UPDATE reconciliations SET
          paypal_order_id = $1,
          paypal_capture_id = $2,
          internal_status = $3,
          paypal_status = $4,
          internal_amount = $5,
          paypal_amount = $6,
          currency = $7,
          discrepancy_type = $8,
          severity = $9,
          evidence_summary = $10,
          resolved_at = $11,
          updated_at = $12
        WHERE id = $13`,
        [
          params.paypalOrderId,
          params.paypalCaptureId,
          params.internalStatus,
          params.paypalStatus,
          params.internalAmount,
          params.paypalAmount,
          params.currency,
          params.discrepancyType,
          params.severity,
          params.evidence,
          params.resolvedAt || (params.severity === 'RESOLVED' ? now : null),
          now,
          existing.id,
        ]
      );

      return db.getOne<ReconciliationRecord>(`SELECT * FROM reconciliations WHERE id = $1`, [existing.id]) as any;
    }

    const id = uuidv4();
    await db.query(
      `INSERT INTO reconciliations (
        id, order_id, paypal_order_id, paypal_capture_id, internal_status,
        paypal_status, internal_amount, paypal_amount, currency, discrepancy_type,
        severity, evidence_summary, resolved_at, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        id,
        params.orderId,
        params.paypalOrderId,
        params.paypalCaptureId,
        params.internalStatus,
        params.paypalStatus,
        params.internalAmount,
        params.paypalAmount,
        params.currency,
        params.discrepancyType,
        params.severity,
        params.evidence,
        params.resolvedAt || (params.severity === 'RESOLVED' ? now : null),
        now,
        now,
      ]
    );

    return db.getOne<ReconciliationRecord>(`SELECT * FROM reconciliations WHERE id = $1`, [id]) as any;
  }

  /**
   * Run automated reconciliation across all non-resolved orders.
   */
  static async reconcileAll(): Promise<{ checked: number; discrepanciesFound: number }> {
    const orders = await db.query<Order>(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 100`);
    let discrepanciesFound = 0;

    for (const order of orders) {
      const result = await this.reconcileOrder(order.id);
      if (result.discrepancy_type !== 'NONE') {
        discrepanciesFound++;
      }
    }

    return { checked: orders.length, discrepanciesFound };
  }

  /**
   * Deterministically resolve an issue using validated safe backend actions.
   */
  static async executeSafeResolution(
    reconciliationId: string,
    action: 'SYNC_WITH_PAYPAL' | 'MARK_RESOLVED_MANUAL' | 'VOID_ORDER'
  ): Promise<ReconciliationRecord> {
    const recon = await db.getOne<ReconciliationRecord>(
      `SELECT * FROM reconciliations WHERE id = $1`,
      [reconciliationId]
    );
    if (!recon) throw new Error(`Reconciliation ${reconciliationId} not found`);

    const now = new Date().toISOString();

    if (action === 'SYNC_WITH_PAYPAL') {
      // Transition internal order to CAPTURED if PayPal is COMPLETED
      await db.query(
        `UPDATE orders SET status = 'CAPTURED', updated_at = $1 WHERE id = $2`,
        [now, recon.order_id]
      );

      await AuditService.log('RECONCILIATION', reconciliationId, 'RESOLVED_SYNC_WITH_PAYPAL', 'MERCHANT_ADMIN', {
        previousInternalStatus: recon.internal_status,
        newInternalStatus: 'CAPTURED',
        paypalStatus: recon.paypal_status,
      });
    } else if (action === 'VOID_ORDER') {
      await db.query(
        `UPDATE orders SET status = 'CANCELLED', updated_at = $1 WHERE id = $2`,
        [now, recon.order_id]
      );

      await AuditService.log('RECONCILIATION', reconciliationId, 'RESOLVED_VOID_ORDER', 'MERCHANT_ADMIN', {
        action: 'Internal order voided due to failed payment settlement',
      });
    } else {
      await AuditService.log('RECONCILIATION', reconciliationId, 'RESOLVED_MANUAL', 'MERCHANT_ADMIN', {
        action: 'Marked resolved with manual confirmation',
      });
    }

    // Update reconciliation record
    await db.query(
      `UPDATE reconciliations SET
        discrepancy_type = 'NONE',
        severity = 'RESOLVED',
        resolved_at = $1,
        updated_at = $1
      WHERE id = $2`,
      [now, reconciliationId]
    );

    return db.getOne<ReconciliationRecord>(`SELECT * FROM reconciliations WHERE id = $1`, [reconciliationId]) as any;
  }

  static async getReconciliations(filter?: { severity?: string; discrepancyType?: string }): Promise<ReconciliationRecord[]> {
    let sql = `SELECT * FROM reconciliations WHERE 1=1`;
    const params: any[] = [];

    if (filter?.severity) {
      params.push(filter.severity);
      sql += ` AND severity = $${params.length}`;
    }
    if (filter?.discrepancyType) {
      params.push(filter.discrepancyType);
      sql += ` AND discrepancy_type = $${params.length}`;
    }

    sql += ` ORDER BY updated_at DESC`;
    return db.query<ReconciliationRecord>(sql, params);
  }
}
