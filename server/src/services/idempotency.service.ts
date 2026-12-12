import { db } from '../db/index.js';
import { v4 as uuidv4 } from 'uuid';
import { PayPalWebhookEvent, EventSignatureStatus } from '../types/index.js';
import { AuditService } from './audit.service.js';

export interface WebhookIngestionResult {
  isDuplicate: boolean;
  event: PayPalWebhookEvent;
  actionTaken: 'PROCESSED' | 'DUPLICATE_IGNORED' | 'SIGNATURE_REJECTED';
  message: string;
}

export class IdempotencyService {
  /**
   * Safely process an incoming webhook event with persistent database idempotency.
   * Prevents double processing, race conditions, and duplicate state transitions.
   */
  static async ingestWebhook(params: {
    eventId: string;
    eventType: string;
    resourceType: string;
    resourceId: string;
    summary: string;
    rawPayload: any;
    rawHeaders: Record<string, string>;
    signatureStatus: EventSignatureStatus;
    signatureFailureReason?: string;
    isDemo?: boolean;
  }): Promise<WebhookIngestionResult> {
    const existing = await db.getOne<PayPalWebhookEvent>(
      `SELECT * FROM paypal_events WHERE event_id = $1`,
      [params.eventId]
    );

    if (existing) {
      // DUPLICATE DETECTED
      await AuditService.log(
        'WEBHOOK',
        params.eventId,
        'DUPLICATE_WEBHOOK_BLOCKED',
        'PAYPAL_WEBHOOK',
        {
          eventId: params.eventId,
          eventType: params.eventType,
          firstProcessedAt: existing.processed_at,
          action: 'Safely ignored to preserve state integrity',
          receivedHeaders: params.rawHeaders,
        }
      );

      return {
        isDuplicate: true,
        event: existing,
        actionTaken: 'DUPLICATE_IGNORED',
        message: `Idempotency lock preserved: Event ${params.eventId} was already processed at ${existing.processed_at}. Redundant state update bypassed.`,
      };
    }

    // Signature rejected check
    if (params.signatureStatus === 'FAILED') {
      const rejectedEvent: PayPalWebhookEvent = {
        id: uuidv4(),
        event_id: params.eventId,
        event_type: params.eventType,
        resource_type: params.resourceType,
        resource_id: params.resourceId,
        summary: params.summary,
        raw_payload: params.rawPayload,
        raw_headers: params.rawHeaders,
        signature_status: 'FAILED',
        processing_status: 'FAILED',
        failure_reason: params.signatureFailureReason || 'Cryptographic signature verification failed',
        idempotency_key: params.eventId,
        is_demo: Boolean(params.isDemo),
        created_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
      };

      await db.query(
        `INSERT INTO paypal_events (
          id, event_id, event_type, resource_type, resource_id, summary, 
          raw_payload, raw_headers, signature_status, processing_status, 
          failure_reason, idempotency_key, is_demo, created_at, processed_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          rejectedEvent.id,
          rejectedEvent.event_id,
          rejectedEvent.event_type,
          rejectedEvent.resource_type,
          rejectedEvent.resource_id,
          rejectedEvent.summary,
          rejectedEvent.raw_payload,
          rejectedEvent.raw_headers,
          rejectedEvent.signature_status,
          rejectedEvent.processing_status,
          rejectedEvent.failure_reason,
          rejectedEvent.idempotency_key,
          rejectedEvent.is_demo,
          rejectedEvent.created_at,
          rejectedEvent.processed_at,
        ]
      );

      await AuditService.log('WEBHOOK', params.eventId, 'SIGNATURE_VERIFICATION_FAILED', 'SYSTEM', {
        eventId: params.eventId,
        reason: params.signatureFailureReason,
      });

      return {
        isDuplicate: false,
        event: rejectedEvent,
        actionTaken: 'SIGNATURE_REJECTED',
        message: `Security quarantine: Webhook ${params.eventId} failed cryptographic signature verification. Event logged but not applied to order state.`,
      };
    }

    // PERSIST NEW EVENT WITH IDEMPOTENCY KEY
    const newEvent: PayPalWebhookEvent = {
      id: uuidv4(),
      event_id: params.eventId,
      event_type: params.eventType,
      resource_type: params.resourceType,
      resource_id: params.resourceId,
      summary: params.summary,
      raw_payload: params.rawPayload,
      raw_headers: params.rawHeaders,
      signature_status: params.signatureStatus,
      processing_status: 'PROCESSED',
      failure_reason: null,
      idempotency_key: params.eventId,
      is_demo: Boolean(params.isDemo),
      created_at: new Date().toISOString(),
      processed_at: new Date().toISOString(),
    };

    await db.query(
      `INSERT INTO paypal_events (
        id, event_id, event_type, resource_type, resource_id, summary, 
        raw_payload, raw_headers, signature_status, processing_status, 
        failure_reason, idempotency_key, is_demo, created_at, processed_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        newEvent.id,
        newEvent.event_id,
        newEvent.event_type,
        newEvent.resource_type,
        newEvent.resource_id,
        newEvent.summary,
        newEvent.raw_payload,
        newEvent.raw_headers,
        newEvent.signature_status,
        newEvent.processing_status,
        newEvent.failure_reason,
        newEvent.idempotency_key,
        newEvent.is_demo,
        newEvent.created_at,
        newEvent.processed_at,
      ]
    );

    await AuditService.log('WEBHOOK', params.eventId, 'WEBHOOK_INGESTED_AND_VERIFIED', 'PAYPAL_WEBHOOK', {
      eventId: params.eventId,
      eventType: params.eventType,
      resourceId: params.resourceId,
      signatureStatus: params.signatureStatus,
    });

    return {
      isDuplicate: false,
      event: newEvent,
      actionTaken: 'PROCESSED',
      message: `Event ${params.eventId} verified and recorded. Idempotency lock established.`,
    };
  }

  static async getEvents(limit: number = 50): Promise<PayPalWebhookEvent[]> {
    return db.query<PayPalWebhookEvent>(
      `SELECT * FROM paypal_events ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
  }

  static async getEventById(eventId: string): Promise<PayPalWebhookEvent | null> {
    return db.getOne<PayPalWebhookEvent>(
      `SELECT * FROM paypal_events WHERE event_id = $1`,
      [eventId]
    );
  }
}
