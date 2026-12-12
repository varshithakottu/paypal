export type OrderStatus = 'PENDING' | 'APPROVED' | 'CAPTURED' | 'FAILED' | 'CANCELLED';

export type EventSignatureStatus = 'VERIFIED' | 'FAILED' | 'SIMULATED_DEMO' | 'UNVERIFIED';

export type EventProcessingStatus = 'PROCESSED' | 'DUPLICATE_IGNORED' | 'FAILED';

export type DiscrepancyType =
  | 'NONE'
  | 'AMOUNT_MISMATCH'
  | 'STATUS_DESYNC'
  | 'MISSING_WEBHOOK'
  | 'DUPLICATE_CAPTURE_ATTEMPT'
  | 'SIGNATURE_SPOOFED'
  | 'UNKNOWN_EVENT';

export type SeverityLevel = 'RESOLVED' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface Order {
  id: string;
  merchant_order_id: string;
  customer_email: string;
  amount: number;
  currency: string;
  status: OrderStatus;
  paypal_order_id: string | null;
  paypal_capture_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface PayPalWebhookEvent {
  id: string;
  event_id: string; // PayPal event ID (e.g., WH-...)
  event_type: string; // e.g. PAYMENT.CAPTURE.COMPLETED
  resource_type: string;
  resource_id: string;
  summary: string;
  raw_payload: any;
  raw_headers: Record<string, string>;
  signature_status: EventSignatureStatus;
  processing_status: EventProcessingStatus;
  failure_reason: string | null;
  idempotency_key: string;
  is_demo: boolean;
  created_at: string;
  processed_at: string;
}

export interface ReconciliationRecord {
  id: string;
  order_id: string;
  paypal_order_id: string | null;
  paypal_capture_id: string | null;
  internal_status: OrderStatus;
  paypal_status: string | null;
  internal_amount: number;
  paypal_amount: number | null;
  currency: string;
  discrepancy_type: DiscrepancyType;
  severity: SeverityLevel;
  evidence_summary: {
    rule_triggered: string;
    description: string;
    internal_data: Record<string, any>;
    paypal_data: Record<string, any>;
    timestamp: string;
  };
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  entity_type: 'ORDER' | 'WEBHOOK' | 'RECONCILIATION' | 'SYSTEM' | 'AI_AGENT';
  entity_id: string;
  action: string;
  actor: 'SYSTEM' | 'PAYPAL_WEBHOOK' | 'MERCHANT_ADMIN' | 'AI_COPILOT';
  details: Record<string, any>;
  created_at: string;
}

export interface AIDiagnosis {
  id: string;
  reconciliation_id: string;
  order_id: string;
  diagnosis_title: string;
  root_cause_analysis: string;
  verified_evidence: Array<{
    source: 'PAYPAL_API' | 'INTERNAL_DB' | 'WEBHOOK_HEADER' | 'IDEMPOTENCY_LEDGER';
    claim: string;
    verified: boolean;
  }>;
  recommended_safe_action:
    | 'SYNC_WITH_PAYPAL'
    | 'RECAPTURE'
    | 'VOID_INTERNAL_ORDER'
    | 'MANUAL_ESCROW_REVIEW'
    | 'DISMISS_DUPLICATE'
    | 'QUARANTINE_WEBHOOK';
  safe_action_payload: Record<string, any>;
  confidence_score: number;
  provider_model: string;
  is_demo_mode: boolean;
  created_at: string;
}

export interface DemoScenarioResult {
  scenarioId: string;
  name: string;
  description: string;
  orderId: string;
  merchantOrderId: string;
  paypalOrderId: string;
  eventsSent: number;
  duplicateEventsIgnored: number;
  reconciliationStatus: DiscrepancyType;
  severity: SeverityLevel;
  aiDiagnosisAvailable: boolean;
  auditTrailCount: number;
  timeline: Array<{
    step: string;
    status: 'success' | 'warning' | 'error' | 'info';
    message: string;
    timestamp: string;
    details?: any;
  }>;
}
