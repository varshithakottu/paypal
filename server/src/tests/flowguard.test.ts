import test from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../db/index.js';
import { IdempotencyService } from '../services/idempotency.service.js';
import { ReconciliationService } from '../services/reconciliation.service.js';
import { AICopilotService } from '../services/ai.service.js';
import { v4 as uuidv4 } from 'uuid';

test('FlowGuard Backend Engine Test Suite', async (t) => {
  // Initialize Database
  await db.init();

  await t.test('1. Idempotency Engine: Intercepts duplicate webhooks without double processing', async () => {
    const eventId = `WH-TEST-DUP-${Date.now()}`;
    const resourceId = `RES-${Date.now()}`;
    const now = new Date().toISOString();

    // First arrival
    const firstDelivery = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId,
      summary: 'Test payment capture',
      rawPayload: { id: resourceId, amount: { value: '100.00', currency_code: 'USD' } },
      rawHeaders: { 'paypal-auth-algo': 'SHA256withRSA', 'paypal-transmission-sig': 'SIG_TEST' },
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });

    assert.equal(firstDelivery.isDuplicate, false);
    assert.equal(firstDelivery.actionTaken, 'PROCESSED');

    // Duplicate replay #1
    const duplicateDelivery1 = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId,
      summary: 'Test payment capture duplicate',
      rawPayload: { id: resourceId, amount: { value: '100.00', currency_code: 'USD' } },
      rawHeaders: { 'paypal-auth-algo': 'SHA256withRSA', 'paypal-transmission-sig': 'SIG_TEST' },
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });

    assert.equal(duplicateDelivery1.isDuplicate, true);
    assert.equal(duplicateDelivery1.actionTaken, 'DUPLICATE_IGNORED');

    // Duplicate replay #2
    const duplicateDelivery2 = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId,
      summary: 'Test payment capture duplicate 2',
      rawPayload: { id: resourceId, amount: { value: '100.00', currency_code: 'USD' } },
      rawHeaders: { 'paypal-auth-algo': 'SHA256withRSA', 'paypal-transmission-sig': 'SIG_TEST' },
      signatureStatus: 'SIMULATED_DEMO',
      isDemo: true,
    });

    assert.equal(duplicateDelivery2.isDuplicate, true);
    assert.equal(duplicateDelivery2.actionTaken, 'DUPLICATE_IGNORED');
  });

  await t.test('2. Signature Security: Quarantines invalid or spoofed signatures', async () => {
    const eventId = `WH-TEST-SPOOF-${Date.now()}`;
    const resourceId = `RES-SPOOF-${Date.now()}`;

    const spoofedDelivery = await IdempotencyService.ingestWebhook({
      eventId,
      eventType: 'PAYMENT.CAPTURE.COMPLETED',
      resourceType: 'capture',
      resourceId,
      summary: 'Spoofed payment event',
      rawPayload: { id: resourceId },
      rawHeaders: { 'paypal-transmission-sig': 'SPOOFED_INVALID_SIG' },
      signatureStatus: 'FAILED',
      signatureFailureReason: 'RSA verification failed: signature does not match public cert',
      isDemo: true,
    });

    assert.equal(spoofedDelivery.isDuplicate, false);
    assert.equal(spoofedDelivery.actionTaken, 'SIGNATURE_REJECTED');

    // Ensure event is marked FAILED in database
    const stored = await IdempotencyService.getEventById(eventId);
    assert.ok(stored);
    assert.equal(stored?.signature_status, 'FAILED');
    assert.equal(stored?.processing_status, 'FAILED');
  });

  await t.test('3. Reconciliation Engine: Detects Amount Mismatch and Cart Tampering', async () => {
    const orderId = uuidv4();
    const merchantOrderId = `TEST-TAMPER-${Date.now()}`;
    const paypalOrderId = `PP-${Date.now()}`;
    const now = new Date().toISOString();

    // Order created internally with amount $250.00
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'test@example.com', 250.00, 'USD', 'PENDING', paypalOrderId, null, now, now]
    );

    // Reconcile order - mock returns $99.99 for sandbox order
    const recon = await ReconciliationService.reconcileOrder(orderId);

    assert.equal(recon.order_id, orderId);
    assert.equal(recon.discrepancy_type, 'AMOUNT_MISMATCH');
    assert.equal(recon.severity, 'CRITICAL');
    assert.ok(recon.evidence_summary.rule_triggered.includes('FINANCIAL'));
    assert.ok(recon.evidence_summary.description.includes('Delta'));
  });

  await t.test('4. AI Copilot: Generates Grounded Forensics and Deterministic Safe Action', async () => {
    const orderId = uuidv4();
    const merchantOrderId = `TEST-AI-${Date.now()}`;
    const now = new Date().toISOString();

    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'test@example.com', 150.00, 'USD', 'PENDING', `PP-AI-${Date.now()}`, null, now, now]
    );

    const recon = await ReconciliationService.reconcileOrder(orderId);
    const diagnosis = await AICopilotService.diagnoseDiscrepancy(recon.id);

    assert.ok(diagnosis.id);
    assert.ok(diagnosis.diagnosis_title.length > 5);
    assert.ok(diagnosis.root_cause_analysis.length > 20);
    assert.ok(Array.isArray(diagnosis.verified_evidence));
    assert.ok(diagnosis.verified_evidence.length > 0);
    assert.ok(['SYNC_WITH_PAYPAL', 'RECAPTURE', 'VOID_INTERNAL_ORDER', 'MANUAL_ESCROW_REVIEW', 'DISMISS_DUPLICATE', 'QUARANTINE_WEBHOOK'].includes(diagnosis.recommended_safe_action));
    assert.ok(diagnosis.confidence_score >= 0.8);
  });

  await t.test('5. Safe Resolution: Deterministically executes state reconciliation', async () => {
    const orderId = uuidv4();
    const merchantOrderId = `TEST-RES-${Date.now()}`;
    const now = new Date().toISOString();

    // In this test, amount is 99.99 so that when PaypalService.getOrderDetails returns 99.99, it is NOT an amount mismatch!
    await db.query(
      `INSERT INTO orders (id, merchant_order_id, customer_email, amount, currency, status, paypal_order_id, paypal_capture_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [orderId, merchantOrderId, 'test@example.com', 99.99, 'USD', 'PENDING', `PP-RES-${Date.now()}`, null, now, now]
    );

    const recon = await ReconciliationService.reconcileOrder(orderId);
    assert.equal(recon.discrepancy_type, 'MISSING_WEBHOOK');

    const resolved = await ReconciliationService.executeSafeResolution(recon.id, 'SYNC_WITH_PAYPAL');

    assert.equal(resolved.severity, 'RESOLVED');
    assert.equal(resolved.discrepancy_type, 'NONE');
    assert.ok(resolved.resolved_at);

    // Verify order was transitioned
    const order = await db.getOne(`SELECT * FROM orders WHERE id = $1`, [orderId]);
    assert.equal(order.status, 'CAPTURED');
  });

  await t.test('6. Dispute Evidence: Manages required documents and evidence strength score', async () => {
    const { DisputeService } = await import('../services/dispute.service.js');
    const disputes = await DisputeService.listDisputes();
    assert.ok(disputes.length > 0);

    const dispute = disputes[0];
    assert.ok(dispute.dispute_id);
    assert.ok(Array.isArray(dispute.checklist));
    assert.ok(dispute.ai_evidence_summary.strength_score >= 0);

    // Update a checklist item
    const itemId = dispute.checklist[0].id;
    const updated = await DisputeService.updateChecklist(dispute.id, itemId, false);
    assert.equal(updated.checklist[0].is_provided, false);
  });

  await t.test('7. Conversational AI: Returns structured 7-part explanation grounded in facts', async () => {
    const queryResult = await AICopilotService.answerQuery('Why is this order still pending?');
    assert.ok(queryResult.short_explanation);
    assert.ok(Array.isArray(queryResult.supporting_verified_facts));
    assert.ok(queryResult.likely_cause_hypothesis.startsWith('Hypothesis:'));
    assert.ok(queryResult.recommended_diagnostic_action);
    assert.ok(queryResult.safety_limitations);
    assert.ok(queryResult.documentation_link.includes('paypal.com'));
  });
});
