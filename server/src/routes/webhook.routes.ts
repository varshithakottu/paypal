import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import { PaypalService } from '../services/paypal.service.js';
import { IdempotencyService } from '../services/idempotency.service.js';
import { ReconciliationService } from '../services/reconciliation.service.js';
import { EventSignatureStatus, Order } from '../types/index.js';

export const webhookRouter = Router();

// Ingest incoming PayPal Webhook
webhookRouter.post('/paypal', async (req: Request, res: Response) => {
  try {
    const rawHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === 'string') rawHeaders[k.toLowerCase()] = v;
    }

    const authAlgo = rawHeaders['paypal-auth-algo'] || '';
    const certUrl = rawHeaders['paypal-cert-url'] || '';
    const transmissionId = rawHeaders['paypal-transmission-id'] || '';
    const transmissionSig = rawHeaders['paypal-transmission-sig'] || '';
    const transmissionTime = rawHeaders['paypal-transmission-time'] || '';

    const webhookBody = req.body;
    const eventId = webhookBody.id || transmissionId || `WH-${Date.now()}`;
    const eventType = webhookBody.event_type || 'PAYMENT.CAPTURE.COMPLETED';
    const resource = webhookBody.resource || {};
    const resourceType = webhookBody.resource_type || 'capture';
    const resourceId = resource.id || resource.parent_payment || eventId;
    const summary = webhookBody.summary || `PayPal event ${eventType}`;

    // 1. Verify Cryptographic Signature
    const sigVerification = await PaypalService.verifyWebhookSignature({
      authAlgo,
      certUrl,
      transmissionId,
      transmissionSig,
      transmissionTime,
      webhookEvent: webhookBody,
    });

    let signatureStatus: EventSignatureStatus = 'UNVERIFIED';
    if (sigVerification.isSimulated) {
      signatureStatus = sigVerification.verified ? 'SIMULATED_DEMO' : 'FAILED';
    } else {
      signatureStatus = sigVerification.verified ? 'VERIFIED' : 'FAILED';
    }

    // 2. Persistent Idempotency Check & Ingestion
    const result = await IdempotencyService.ingestWebhook({
      eventId,
      eventType,
      resourceType,
      resourceId,
      summary,
      rawPayload: webhookBody,
      rawHeaders,
      signatureStatus,
      signatureFailureReason: sigVerification.reason,
      isDemo: Boolean(sigVerification.isSimulated),
    });

    // 3. Process business state if verified and non-duplicate
    if (result.actionTaken === 'PROCESSED') {
      if (eventType === 'PAYMENT.CAPTURE.COMPLETED') {
        const paypalOrderId = resource.supplementary_data?.related_ids?.order_id || resourceId;

        // Find corresponding internal order
        const order = await db.getOne<Order>(
          `SELECT * FROM orders WHERE paypal_order_id = $1 OR id = $1`,
          [paypalOrderId]
        );

        if (order) {
          const now = new Date().toISOString();
          await db.query(
            `UPDATE orders SET status = 'CAPTURED', paypal_capture_id = $1, updated_at = $2 WHERE id = $3`,
            [resource.id || `CAP-${Date.now()}`, now, order.id]
          );

          // Reconcile order
          await ReconciliationService.reconcileOrder(order.id);
        }
      }
    }

    // Return standard HTTP 200/202 to webhook sender
    res.status(200).json({
      received: true,
      eventId,
      actionTaken: result.actionTaken,
      message: result.message,
    });
  } catch (err: any) {
    console.error('Webhook processing exception:', err);
    res.status(500).json({ error: err.message });
  }
});

// List logged webhook events
webhookRouter.get('/', async (req: Request, res: Response) => {
  try {
    const limit = parseInt(req.query.limit as string || '50', 10);
    const events = await IdempotencyService.getEvents(limit);
    res.json({ events });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get single event
webhookRouter.get('/:id', async (req: Request, res: Response) => {
  try {
    const event = await IdempotencyService.getEventById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json({ event });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Real Deduplication Simulator: Replays an identical webhook to exercise real idempotency
webhookRouter.post('/simulate-duplicate', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.body;
    let targetEvent: any;

    if (eventId) {
      targetEvent = await IdempotencyService.getEventById(eventId);
    } else {
      const recent = await IdempotencyService.getEvents(1);
      targetEvent = recent.length > 0 ? recent[0] : null;
    }

    if (!targetEvent) {
      return res.status(400).json({
        error: 'No prior webhook event available to duplicate. Run a checkout or demo scenario first.',
      });
    }

    // Ingest the EXACT same event ID through the real Idempotency Service
    const replayResult = await IdempotencyService.ingestWebhook({
      eventId: targetEvent.event_id,
      eventType: targetEvent.event_type,
      resourceType: targetEvent.resource_type,
      resourceId: targetEvent.resource_id,
      summary: `[REPLAY TEST] Simulated duplicate transmission of ${targetEvent.event_id}`,
      rawPayload: targetEvent.raw_payload,
      rawHeaders: targetEvent.raw_headers,
      signatureStatus: targetEvent.signature_status,
      isDemo: true,
    });

    res.json({
      success: true,
      originalEventId: targetEvent.event_id,
      isDuplicate: replayResult.isDuplicate,
      actionTaken: replayResult.actionTaken,
      message: replayResult.message,
      firstProcessedAt: targetEvent.processed_at,
      replayedAt: new Date().toISOString(),
      testedAgainst: 'Persistent Database Unique Constraint',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
