import { db } from '../db/index.js';
import { config } from '../config/index.js';
import { v4 as uuidv4 } from 'uuid';
import { AuditService } from './audit.service.js';

export interface DisputeEvidenceCase {
  id: string;
  dispute_id: string;
  order_id: string;
  merchant_order_id: string;
  paypal_capture_id: string;
  amount: number;
  currency: string;
  reason: 'MERCHANDISE_OR_SERVICE_NOT_RECEIVED' | 'UNAUTHORIZED_TRANSACTION' | 'SIGNIFICANTLY_NOT_AS_DESCRIBED';
  status: 'EVIDENCE_COLLECTION' | 'UNDER_REVIEW' | 'RESOLVED_MERCHANT_FAVOR' | 'RESOLVED_BUYER_FAVOR';
  buyer_email: string;
  invoice_reference: string;
  carrier_name: string | null;
  tracking_number: string | null;
  delivery_confirmation_code: string | null;
  delivery_timestamp: string | null;
  shipping_address: {
    recipient_name: string;
    line1: string;
    city: string;
    state: string;
    postal_code: string;
    country_code: string;
  };
  policy_citations: Array<{
    title: string;
    section: string;
    requirement: string;
    status: 'SATISFIED' | 'ATTENTION_REQUIRED' | 'NOT_APPLICABLE';
  }>;
  checklist: Array<{
    id: string;
    item: string;
    category: 'PROOF_OF_FULFILLMENT' | 'CUSTOMER_COMMUNICATION' | 'TRANSACTION_RECORDS';
    is_provided: boolean;
    required_for_seller_protection: boolean;
    notes: string;
  }>;
  ai_evidence_summary: {
    summary: string;
    strength_score: number; // 0 to 100
    missing_elements: string[];
    recommended_submission_strategy: string;
  };
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export class DisputeService {
  /**
   * Initializes dispute cases schema
   */
  static async initSchema(): Promise<void> {
    if (config.isPostgres) {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS dispute_evidence (
          id VARCHAR(64) PRIMARY KEY,
          dispute_id VARCHAR(128) UNIQUE NOT NULL,
          order_id VARCHAR(64) NOT NULL,
          merchant_order_id VARCHAR(128) NOT NULL,
          paypal_capture_id VARCHAR(128) NOT NULL,
          amount NUMERIC(10, 2) NOT NULL,
          currency VARCHAR(10) NOT NULL DEFAULT 'USD',
          reason VARCHAR(64) NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'EVIDENCE_COLLECTION',
          buyer_email VARCHAR(255) NOT NULL,
          invoice_reference VARCHAR(128) NOT NULL,
          carrier_name VARCHAR(128),
          tracking_number VARCHAR(128),
          delivery_confirmation_code VARCHAR(128),
          delivery_timestamp TIMESTAMPTZ,
          shipping_address JSONB NOT NULL,
          policy_citations JSONB NOT NULL,
          checklist JSONB NOT NULL,
          ai_evidence_summary JSONB NOT NULL,
          is_demo BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    } else {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS dispute_evidence (
          id TEXT PRIMARY KEY,
          dispute_id TEXT UNIQUE NOT NULL,
          order_id TEXT NOT NULL,
          merchant_order_id TEXT NOT NULL,
          paypal_capture_id TEXT NOT NULL,
          amount REAL NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          reason TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'EVIDENCE_COLLECTION',
          buyer_email TEXT NOT NULL,
          invoice_reference TEXT NOT NULL,
          carrier_name TEXT,
          tracking_number TEXT,
          delivery_confirmation_code TEXT,
          delivery_timestamp TEXT,
          shipping_address TEXT NOT NULL,
          policy_citations TEXT NOT NULL,
          checklist TEXT NOT NULL,
          ai_evidence_summary TEXT NOT NULL,
          is_demo INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
    }
  }

  static async listDisputes(): Promise<DisputeEvidenceCase[]> {
    await this.initSchema();
    const disputes = await db.query<DisputeEvidenceCase>(
      `SELECT * FROM dispute_evidence ORDER BY created_at DESC`
    );

    if (disputes.length === 0) {
      // Seed default demonstration dispute cases
      await this.seedDemoDisputes();
      return db.query<DisputeEvidenceCase>(`SELECT * FROM dispute_evidence ORDER BY created_at DESC`);
    }

    return disputes;
  }

  static async getDispute(id: string): Promise<DisputeEvidenceCase | null> {
    await this.initSchema();
    return db.getOne<DisputeEvidenceCase>(
      `SELECT * FROM dispute_evidence WHERE id = $1 OR dispute_id = $1`,
      [id]
    );
  }

  static async updateChecklist(
    disputeId: string,
    itemId: string,
    isProvided: boolean
  ): Promise<DisputeEvidenceCase> {
    const dispute = await this.getDispute(disputeId);
    if (!dispute) throw new Error(`Dispute ${disputeId} not found`);

    const updatedChecklist = dispute.checklist.map((c) =>
      c.id === itemId ? { ...c, is_provided: isProvided } : c
    );

    // Recalculate strength score
    const totalRequired = updatedChecklist.filter((c) => c.required_for_seller_protection).length;
    const providedRequired = updatedChecklist.filter((c) => c.required_for_seller_protection && c.is_provided).length;
    const newScore = totalRequired > 0 ? Math.round((providedRequired / totalRequired) * 100) : 50;

    const updatedSummary = {
      ...dispute.ai_evidence_summary,
      strength_score: newScore,
      missing_elements: updatedChecklist
        .filter((c) => c.required_for_seller_protection && !c.is_provided)
        .map((c) => c.item),
    };

    const now = new Date().toISOString();
    await db.query(
      `UPDATE dispute_evidence SET
        checklist = $1,
        ai_evidence_summary = $2,
        updated_at = $3
      WHERE id = $4`,
      [updatedChecklist, updatedSummary, now, dispute.id]
    );

    await AuditService.log('SYSTEM', dispute.id, 'DISPUTE_CHECKLIST_UPDATED', 'MERCHANT_ADMIN', {
      itemId,
      isProvided,
      newScore,
    });

    return (await this.getDispute(dispute.id))!;
  }

  private static async seedDemoDisputes(): Promise<void> {
    const now = new Date().toISOString();
    const demo1: DisputeEvidenceCase = {
      id: uuidv4(),
      dispute_id: 'PP-DISPUTE-8921-DEMO',
      order_id: 'DEMO-ORD-1044',
      merchant_order_id: 'FG-ORD-1044',
      paypal_capture_id: 'CAP-DEMO-8921-A',
      amount: 149.99,
      currency: 'USD',
      reason: 'MERCHANDISE_OR_SERVICE_NOT_RECEIVED',
      status: 'EVIDENCE_COLLECTION',
      buyer_email: 'buyer.morgan@example.com',
      invoice_reference: 'INV-2026-0891',
      carrier_name: 'United Parcel Service (UPS)',
      tracking_number: '1Z9999999999999999',
      delivery_confirmation_code: 'UPS-DELIVERED-SIGNED',
      delivery_timestamp: '2026-10-24T14:30:00Z',
      shipping_address: {
        recipient_name: 'Morgan Blake',
        line1: '742 Evergreen Terrace',
        city: 'Springfield',
        state: 'OR',
        postal_code: '97477',
        country_code: 'US',
      },
      policy_citations: [
        {
          title: 'PayPal Seller Protection Policy',
          section: 'Section 11.3: Proof of Delivery Requirements',
          requirement: 'Online verifiable tracking number showing delivery address matching transaction details.',
          status: 'SATISFIED',
        },
        {
          title: 'Intangible / Digital Fulfillment Rules',
          section: 'Section 11.5: Access Logs',
          requirement: 'Timestamped IP access logs confirming account authentication for non-physical goods.',
          status: 'NOT_APPLICABLE',
        },
      ],
      checklist: [
        {
          id: 'item-1',
          item: 'Online Verifiable Proof of Delivery with carrier timestamp',
          category: 'PROOF_OF_FULFILLMENT',
          is_provided: true,
          required_for_seller_protection: true,
          notes: 'UPS delivery confirmation attached with signature match.',
        },
        {
          id: 'item-2',
          item: 'Original order confirmation email receipt',
          category: 'TRANSACTION_RECORDS',
          is_provided: true,
          required_for_seller_protection: true,
          notes: 'Dispatched to buyer.morgan@example.com at checkout.',
        },
        {
          id: 'item-3',
          item: 'Customer support pre-dispute correspondence history',
          category: 'CUSTOMER_COMMUNICATION',
          is_provided: false,
          required_for_seller_protection: false,
          notes: 'Buyer opened dispute directly without contacting merchant helpdesk.',
        },
      ],
      ai_evidence_summary: {
        summary: 'Strong defense packet for Item Not Received. Verified carrier tracking matches PayPal shipping address exactly. Signature confirmation on file.',
        strength_score: 95,
        missing_elements: [],
        recommended_submission_strategy: 'Submit proof of delivery with UPS tracking URL and original order confirmation receipt.',
      },
      is_demo: true,
      created_at: now,
      updated_at: now,
    };

    await db.query(
      `INSERT INTO dispute_evidence (
        id, dispute_id, order_id, merchant_order_id, paypal_capture_id,
        amount, currency, reason, status, buyer_email, invoice_reference,
        carrier_name, tracking_number, delivery_confirmation_code,
        delivery_timestamp, shipping_address, policy_citations, checklist,
        ai_evidence_summary, is_demo, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)`,
      [
        demo1.id,
        demo1.dispute_id,
        demo1.order_id,
        demo1.merchant_order_id,
        demo1.paypal_capture_id,
        demo1.amount,
        demo1.currency,
        demo1.reason,
        demo1.status,
        demo1.buyer_email,
        demo1.invoice_reference,
        demo1.carrier_name,
        demo1.tracking_number,
        demo1.delivery_confirmation_code,
        demo1.delivery_timestamp,
        demo1.shipping_address,
        demo1.policy_citations,
        demo1.checklist,
        demo1.ai_evidence_summary,
        demo1.is_demo,
        demo1.created_at,
        demo1.updated_at,
      ]
    );
  }
}
