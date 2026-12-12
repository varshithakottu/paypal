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
  event_id: string;
  event_type: string;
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

export interface AnalyticsData {
  orders: {
    total_orders?: number;
    settled_volume?: number;
    total_volume?: number;
    captured_count?: number;
    pending_count?: number;
    failed_count?: number;
  };
  reconciliations: {
    total_reconciliations?: number;
    resolved_count?: number;
    critical_count?: number;
    high_count?: number;
    medium_count?: number;
    active_discrepancies?: number;
  };
  webhooks: {
    total_webhooks?: number;
    duplicates_blocked?: number;
    verified_count?: number;
    failed_signatures?: number;
  };
  recentAudit: AuditLog[];
  trends: Array<{
    name: string;
    settled: number;
    discrepancies: number;
    duplicates: number;
  }>;
}

export interface ConfigStatus {
  status: string;
  version: string;
  paypal: {
    isConfigured: boolean;
    mode: 'sandbox' | 'live';
    hasWebhookId: boolean;
    hasClientId: boolean;
    endpoint: string;
  };
  ai: {
    isConfigured: boolean;
    model: string;
    fallbackActive: boolean;
  };
  storage: {
    type: string;
    isPersistent: boolean;
  };
  timestamp: string;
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
    strength_score: number;
    missing_elements: string[];
    recommended_submission_strategy: string;
  };
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface AIQueryResponse {
  query: string;
  short_explanation: string;
  supporting_verified_facts: Array<{ source: string; claim: string; verified: boolean }>;
  relevant_references: { order_id?: string; event_ids?: string[]; reconciliation_id?: string };
  likely_cause_hypothesis: string;
  recommended_diagnostic_action: string;
  safety_limitations: string;
  documentation_link: string;
  provider: string;
  is_demo: boolean;
}
