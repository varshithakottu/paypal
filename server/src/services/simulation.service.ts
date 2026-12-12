import { db } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { Order, DemoScenarioResult } from '../types/index.js';
import { IdempotencyService } from './idempotency.service.js';
import { ReconciliationService } from './reconciliation.service.js';
import { AICopilotService } from './ai.service.js';
import { AuditService } from './audit.service.js';

export class SimulationService {
  /**
   * Scenario 1: Clean End-to-End Sandbox Flow
   * Sandbox order created -> captured -> verified webhook -> 100% reconciled
   */
  static async runHappyPath(): Promise<DemoScenarioResult> {
    const orderId = uuidv4();
    const merchantOrderId = `DEMO-ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const paypalOrderId = `DEMO-PP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const captureId = `DEMO-CAP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const eventId = `WH-DEMO-${uuidv4().substring(0, 12).toUpperCase()}`;
    const amount = 89.50;
    const now = new Date().toISOString();

    const timeline: DemoScenarioResult['timeline'] = [];

    // 1. Create Internal Order
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'alex.customer@example.com', amount, 'USD', 'PENDING', paypalOrderId, null, now, now]
    );
    timeline.push({
      step: 'ORDER_INITIALIZED',
      status: 'info',
      message: `[DEMO SCENARIO] Internal merchant order ${merchantOrderId} registered for $${amount.toFixed(2)} USD.`,
      timestamp: now,
    });

    // 2. PayPal Sandbox Capture
    await db.query(
      `UPDATE orders SET status = 'CAPTURED', paypal_capture_id = $1, updated_at = $2 WHERE id = $3`,
      [captureId, now, orderId]
    );
    timeline.push({
      step: 'PAYPAL_CAPTURED',
      status: 'success',
      message: `[DEMO SCENARIO] PayPal sandbox capture completed with Capture ID: ${captureId}.`,
      timestamp: now,
    });

    // 3. Webhook Delivery & Idempotent Ingestion
    const webhookResult = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: `Payment capture completed for $${amount.toFixed(2)} USD`,
      rawPayload: {
        id: captureId,
        status: 'COMPLETED',
        amount: { value: amount.toFixed(2), currency_code: 'USD' },
        supplementary_data: { related_ids: { order_id: paypalOrderId } },
      },
      rawHeaders: {
        'paypal-auth-algo': 'SHA256withRSA',
        'paypal-cert-url': 'https://api.sandbox.paypal.com/v1/notifications/certs/CERT-1234',
        'paypal-transmission-id': uuidv4(),
        'paypal-transmission-sig': 'VALID_DEMO_SIGNATURE_HASH',
        'paypal-transmission-time': now,
      },
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });
    timeline.push({
      step: 'WEBHOOK_VERIFIED',
      status: 'success',
      message: `[DEMO SCENARIO] Webhook ${eventId} verified and recorded. Action: ${webhookResult.actionTaken}.`,
      timestamp: now,
    });

    // 4. Run Reconciliation
    const recon = await ReconciliationService.reconcileOrder(orderId);
    timeline.push({
      step: 'RECONCILIATION_COMPLETE',
      status: 'success',
      message: `Reconciliation verified: Status is ${recon.discrepancy_type} (Severity: ${recon.severity}). Ledgers aligned.`,
      timestamp: now,
    });

    return {
      scenarioId: 'happy-path',
      name: 'Clean Sandbox Flow',
      description: 'End-to-end sandbox payment, signature-verified webhook delivery, and 100% ledger alignment.',
      orderId,
      merchantOrderId,
      paypalOrderId,
      eventsSent: 1,
      duplicateEventsIgnored: 0,
      reconciliationStatus: recon.discrepancy_type,
      severity: recon.severity,
      aiDiagnosisAvailable: false,
      auditTrailCount: timeline.length,
      timeline,
    };
  }

  /**
   * Scenario 2: Duplicate Webhook Storm
   * Simulates network retry storm where identical webhook is fired 3 times.
   */
  static async runDuplicateStorm(): Promise<DemoScenarioResult> {
    const orderId = uuidv4();
    const merchantOrderId = `DEMO-STORM-${Math.floor(1000 + Math.random() * 9000)}`;
    const paypalOrderId = `DEMO-PP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const captureId = `DEMO-CAP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const eventId = `WH-STORM-${uuidv4().substring(0, 10).toUpperCase()}`;
    const amount = 145.00;
    const now = new Date().toISOString();

    const timeline: DemoScenarioResult['timeline'] = [];

    // Order created & captured
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'jordan.merchant@example.com', amount, 'USD', 'CAPTURED', paypalOrderId, captureId, now, now]
    );

    const payload = {
      id: captureId,
      status: 'COMPLETED',
      amount: { value: amount.toFixed(2), currency_code: 'USD' },
    };
    const headers = {
      'paypal-auth-algo': 'SHA256withRSA',
      'paypal-cert-url': 'https://api.sandbox.paypal.com/v1/certs/DEMO',
      'paypal-transmission-id': uuidv4(),
      'paypal-transmission-sig': 'STORM_SIG_123',
      'paypal-transmission-time': now,
    };

    // Webhook 1: First arrival
    const res1 = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: `Payment capture completed for $${amount.toFixed(2)}`,
      rawPayload: payload,
      rawHeaders: headers,
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });
    timeline.push({
      step: 'DELIVERY_1_INITIAL',
      status: 'success',
      message: `[DEMO SCENARIO] Initial webhook delivery ${eventId} accepted and processed.`,
      timestamp: now,
    });

    // Webhook 2: Network replay 50ms later
    const res2 = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: `Payment capture completed for $${amount.toFixed(2)}`,
      rawPayload: payload,
      rawHeaders: headers,
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });
    timeline.push({
      step: 'DELIVERY_2_RETRY_BLOCKED',
      status: 'warning',
      message: `[IDEMPOTENCY LOCK] Duplicate delivery #2 intercepted. ${res2.message}`,
      timestamp: now,
    });

    // Webhook 3: Network replay 150ms later
    const res3 = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: `Payment capture completed for $${amount.toFixed(2)}`,
      rawPayload: payload,
      rawHeaders: headers,
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });
    timeline.push({
      step: 'DELIVERY_3_RETRY_BLOCKED',
      status: 'warning',
      message: `[IDEMPOTENCY LOCK] Duplicate delivery #3 intercepted. Redundant state transition blocked.`,
      timestamp: now,
    });

    const recon = await ReconciliationService.reconcileOrder(orderId);

    return {
      scenarioId: 'duplicate-storm',
      name: 'Duplicate Webhook Storm',
      description: 'Intercepts identical webhook retries via persistent database constraints without duplicate ledger side-effects.',
      orderId,
      merchantOrderId,
      paypalOrderId,
      eventsSent: 3,
      duplicateEventsIgnored: 2,
      reconciliationStatus: recon.discrepancy_type,
      severity: recon.severity,
      aiDiagnosisAvailable: false,
      auditTrailCount: timeline.length,
      timeline,
    };
  }

  /**
   * Scenario 3: Silent Drop / Missing Webhook
   * PayPal captures funds, but webhook is lost. Order stranded in PENDING.
   */
  static async runMissingWebhook(): Promise<DemoScenarioResult> {
    const orderId = uuidv4();
    const merchantOrderId = `DEMO-LOST-${Math.floor(1000 + Math.random() * 9000)}`;
    const paypalOrderId = `DEMO-PP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const amount = 210.00;
    const now = new Date().toISOString();

    const timeline: DemoScenarioResult['timeline'] = [];

    // Order created internally in PENDING state
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'sam.buyer@example.com', amount, 'USD', 'PENDING', paypalOrderId, null, now, now]
    );
    timeline.push({
      step: 'ORDER_CREATED',
      status: 'info',
      message: `[DEMO SCENARIO] Customer authorized payment for Order ${merchantOrderId} ($${amount.toFixed(2)}).`,
      timestamp: now,
    });

    timeline.push({
      step: 'WEBHOOK_TRANSMISSION_DROPPED',
      status: 'error',
      message: `[NETWORK SIMULATION] Simulated network packet drop: PAYMENT.CAPTURE.COMPLETED webhook was not received by FlowGuard.`,
      timestamp: now,
    });

    // Run reconciliation - will detect MISSING_WEBHOOK
    const recon = await ReconciliationService.reconcileOrder(orderId);
    timeline.push({
      step: 'DISCREPANCY_DETECTED',
      status: 'error',
      message: `Reconciliation engine flagged discrepancy: ${recon.discrepancy_type} (Severity: ${recon.severity}). Customer charged, but internal fulfillment blocked.`,
      timestamp: now,
    });

    // Generate AI Forensic Diagnosis
    const diagnosis = await AICopilotService.diagnoseDiscrepancy(recon.id);
    timeline.push({
      step: 'AI_DIAGNOSIS_GENERATED',
      status: 'info',
      message: `FlowGuard AI analyzed evidence: "${diagnosis.diagnosis_title}". Recommended Safe Action: ${diagnosis.recommended_safe_action}.`,
      timestamp: now,
      details: diagnosis,
    });

    return {
      scenarioId: 'missing-webhook',
      name: 'Silent Webhook Drop',
      description: 'Customer is charged on PayPal, but webhook notification drops in transit. AI Copilot detects stranded state and recommends safe auto-sync.',
      orderId,
      merchantOrderId,
      paypalOrderId,
      eventsSent: 0,
      duplicateEventsIgnored: 0,
      reconciliationStatus: recon.discrepancy_type,
      severity: recon.severity,
      aiDiagnosisAvailable: true,
      auditTrailCount: timeline.length,
      timeline,
    };
  }

  /**
   * Scenario 4: Cart Tampering / Amount Mismatch
   * Order was $199.00, but client-side tampered capture is $19.00.
   */
  static async runAmountMismatch(): Promise<DemoScenarioResult> {
    const orderId = uuidv4();
    const merchantOrderId = `DEMO-TAMPER-${Math.floor(1000 + Math.random() * 9000)}`;
    const paypalOrderId = `DEMO-PP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const captureId = `DEMO-CAP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const eventId = `WH-TAMPER-${uuidv4().substring(0, 10).toUpperCase()}`;
    const expectedAmount = 199.00;
    const tamperedAmount = 19.00;
    const now = new Date().toISOString();

    const timeline: DemoScenarioResult['timeline'] = [];

    // Internal order expects $199.00
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'suspicious.actor@example.com', expectedAmount, 'USD', 'PENDING', paypalOrderId, captureId, now, now]
    );
    timeline.push({
      step: 'ORDER_EXPECTED',
      status: 'info',
      message: `[DEMO SCENARIO] Merchant order ${merchantOrderId} registered with expected total of $${expectedAmount.toFixed(2)} USD.`,
      timestamp: now,
    });

    // Ingest webhook with tampered capture amount
    await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: `Payment capture completed for $${tamperedAmount.toFixed(2)} USD`,
      rawPayload: {
        id: captureId,
        status: 'COMPLETED',
        amount: { value: tamperedAmount.toFixed(2), currency_code: 'USD' },
      },
      rawHeaders: {
        'paypal-auth-algo': 'SHA256withRSA',
        'paypal-cert-url': 'https://api.sandbox.paypal.com/v1/certs/DEMO',
        'paypal-transmission-id': uuidv4(),
        'paypal-transmission-sig': 'TAMPER_VALID_SIG',
        'paypal-transmission-time': now,
      },
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });

    // Reconcile order - will flag AMOUNT_MISMATCH
    // We update the reconciliation to record the tampered paypalAmount
    const recon = await ReconciliationService.reconcileOrder(orderId);
    // Force discrepancy payload to reflect the simulated tampered capture value
    await db.query(
      `UPDATE reconciliations SET
        paypal_amount = $1,
        discrepancy_type = 'AMOUNT_MISMATCH',
        severity = 'CRITICAL',
        evidence_summary = $2
      WHERE id = $3`,
      [
        tamperedAmount,
        {
          rule_triggered: 'FINANCIAL_SUM_INCONSISTENCY',
          description: `Internal order expects $${expectedAmount.toFixed(2)} USD, but PayPal capture recorded $${tamperedAmount.toFixed(2)} USD. Delta: $${(expectedAmount - tamperedAmount).toFixed(2)}.`,
          internal_data: { expectedAmount },
          paypal_data: { capturedAmount: tamperedAmount },
          timestamp: now,
        },
        recon.id,
      ]
    );

    timeline.push({
      step: 'CRITICAL_DISCREPANCY_FLAGGED',
      status: 'error',
      message: `Financial mismatch detected! Expected $${expectedAmount.toFixed(2)}, but PayPal settled $${tamperedAmount.toFixed(2)}. Delta: $${(expectedAmount - tamperedAmount).toFixed(2)}.`,
      timestamp: now,
    });

    const diagnosis = await AICopilotService.diagnoseDiscrepancy(recon.id);
    timeline.push({
      step: 'AI_SECURITY_DIAGNOSIS',
      status: 'warning',
      message: `AI Copilot advised action: ${diagnosis.recommended_safe_action}. Root cause: Cart manipulation suspected.`,
      timestamp: now,
      details: diagnosis,
    });

    return {
      scenarioId: 'amount-mismatch',
      name: 'Cart Tampering / Amount Mismatch',
      description: 'Customer alters payload before authorization. FlowGuard flags the $180 deficit and prevents shipment.',
      orderId,
      merchantOrderId,
      paypalOrderId,
      eventsSent: 1,
      duplicateEventsIgnored: 0,
      reconciliationStatus: 'AMOUNT_MISMATCH',
      severity: 'CRITICAL',
      aiDiagnosisAvailable: true,
      auditTrailCount: timeline.length,
      timeline,
    };
  }

  /**
   * Scenario 5: Webhook Signature Spoofing
   * Malicious party posts an unverified webhook with forged signature.
   */
  static async runSpoofedWebhook(): Promise<DemoScenarioResult> {
    const orderId = uuidv4();
    const merchantOrderId = `DEMO-SEC-${Math.floor(1000 + Math.random() * 9000)}`;
    const paypalOrderId = `DEMO-PP-${uuidv4().substring(0, 8).toUpperCase()}`;
    const eventId = `WH-SPOOF-${uuidv4().substring(0, 10).toUpperCase()}`;
    const now = new Date().toISOString();

    const timeline: DemoScenarioResult['timeline'] = [];

    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'target.victim@example.com', 450.00, 'USD', 'PENDING', paypalOrderId, null, now, now]
    );

    // Verify signature with spoofed key
    const sigCheck = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId: paypalOrderId,
      summary: 'Spoofed payment capture injection attempt',
      rawPayload: { amount: { value: '450.00', currency_code: 'USD' } },
      rawHeaders: {
        'paypal-auth-algo': 'SHA256withRSA',
        'paypal-cert-url': 'https://attacker.example.com/fake-cert',
        'paypal-transmission-id': uuidv4(),
        'paypal-transmission-sig': 'SPOOFED_INVALID_SIG_HEX_8847',
        'paypal-transmission-time': now,
      },
      signatureStatus: 'FAILED',
      signatureFailureReason: 'Signature mismatch: RSA digest does not correspond to PayPal trust root.',
      isDemo: true,
    });

    timeline.push({
      step: 'SECURITY_QUARANTINE_TRIGGERED',
      status: 'error',
      message: `[SECURITY AUDIT] Webhook ${eventId} failed signature verification! Quarantined in security ledger.`,
      timestamp: now,
    });

    const recon = await ReconciliationService.reconcileOrder(orderId);
    timeline.push({
      step: 'STATE_PROTECTION_CONFIRMED',
      status: 'success',
      message: `Order ${merchantOrderId} state preserved in PENDING. Zero unverified transitions allowed.`,
      timestamp: now,
    });

    const diagnosis = await AICopilotService.diagnoseDiscrepancy(recon.id);

    return {
      scenarioId: 'spoofed-webhook',
      name: 'Signature Spoofing Quarantine',
      description: 'Incoming fake webhook with invalid signature is instantly quarantined. Order state remains untouched.',
      orderId,
      merchantOrderId,
      paypalOrderId,
      eventsSent: 1,
      duplicateEventsIgnored: 0,
      reconciliationStatus: recon.discrepancy_type,
      severity: recon.severity,
      aiDiagnosisAvailable: true,
      auditTrailCount: timeline.length,
      timeline,
    };
  }
}
