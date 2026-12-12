import {
  Order,
  PayPalWebhookEvent,
  ReconciliationRecord,
  AIDiagnosis,
  AnalyticsData,
  ConfigStatus,
  DemoScenarioResult,
} from './types';

const API_BASE = '/api';

export const api = {
  // Config & Health
  async getConfigStatus(): Promise<ConfigStatus> {
    const res = await fetch(`${API_BASE}/config/status`);
    if (!res.ok) throw new Error(`Config error: ${res.statusText}`);
    return res.json();
  },

  // Analytics
  async getAnalytics(): Promise<AnalyticsData> {
    const res = await fetch(`${API_BASE}/analytics`);
    if (!res.ok) throw new Error(`Analytics error: ${res.statusText}`);
    return res.json();
  },

  // Orders
  async getOrders(status?: string): Promise<{ orders: Order[] }> {
    const url = status ? `${API_BASE}/orders?status=${status}` : `${API_BASE}/orders`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Orders error: ${res.statusText}`);
    return res.json();
  },

  async getOrder(id: string): Promise<{
    order: Order;
    events: PayPalWebhookEvent[];
    reconciliation: ReconciliationRecord | null;
    auditLogs: any[];
  }> {
    const res = await fetch(`${API_BASE}/orders/${id}`);
    if (!res.ok) throw new Error(`Order details error: ${res.statusText}`);
    return res.json();
  },

  async createOrder(payload: {
    amount: number;
    currency?: string;
    customerEmail?: string;
    description?: string;
  }): Promise<{ order: Order; paypal: any }> {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`Create order error: ${await res.text()}`);
    return res.json();
  },

  async captureOrder(id: string): Promise<{
    order: Order;
    capture: any;
    reconciliation: ReconciliationRecord;
  }> {
    const res = await fetch(`${API_BASE}/orders/${id}/capture`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error(`Capture error: ${await res.text()}`);
    return res.json();
  },

  // Reconciliations
  async getReconciliations(filter?: {
    severity?: string;
    type?: string;
  }): Promise<{ reconciliations: ReconciliationRecord[] }> {
    const params = new URLSearchParams();
    if (filter?.severity) params.append('severity', filter.severity);
    if (filter?.type) params.append('type', filter.type);
    const res = await fetch(`${API_BASE}/reconciliations?${params.toString()}`);
    if (!res.ok) throw new Error(`Reconciliations error: ${res.statusText}`);
    return res.json();
  },

  async triggerReconciliationSweep(): Promise<{
    message: string;
    checked: number;
    discrepanciesFound: number;
  }> {
    const res = await fetch(`${API_BASE}/reconciliations/sweep`, { method: 'POST' });
    if (!res.ok) throw new Error(`Sweep error: ${res.statusText}`);
    return res.json();
  },

  async resolveReconciliation(
    id: string,
    action: 'SYNC_WITH_PAYPAL' | 'MARK_RESOLVED_MANUAL' | 'VOID_ORDER'
  ): Promise<{ message: string; reconciliation: ReconciliationRecord }> {
    const res = await fetch(`${API_BASE}/reconciliations/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) throw new Error(`Resolve error: ${await res.text()}`);
    return res.json();
  },

  // AI Copilot
  async diagnose(reconciliationId: string): Promise<{ diagnosis: AIDiagnosis }> {
    const res = await fetch(`${API_BASE}/ai/diagnose/${reconciliationId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error(`Diagnosis error: ${await res.text()}`);
    return res.json();
  },

  async getDiagnosis(reconciliationId: string): Promise<{ diagnosis: AIDiagnosis }> {
    const res = await fetch(`${API_BASE}/ai/diagnosis/${reconciliationId}`);
    if (!res.ok) throw new Error(`Get diagnosis error: ${res.statusText}`);
    return res.json();
  },

  // Webhooks
  async getWebhooks(): Promise<{ events: PayPalWebhookEvent[] }> {
    const res = await fetch(`${API_BASE}/webhooks`);
    if (!res.ok) throw new Error(`Webhooks error: ${res.statusText}`);
    return res.json();
  },

  // Simulations
  async runScenario(scenarioId: string): Promise<{
    success: boolean;
    scenario: DemoScenarioResult;
    notice: string;
  }> {
    const res = await fetch(`${API_BASE}/simulate/${scenarioId}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error(`Simulation error: ${await res.text()}`);
    return res.json();
  },

  async resetDemoData(): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/simulate/reset`, { method: 'POST' });
    if (!res.ok) throw new Error(`Reset error: ${await res.text()}`);
    return res.json();
  },

  // Conversational AI Intelligence Query
  async queryIntelligence(query: string, orderId?: string): Promise<{ result: import('./types').AIQueryResponse }> {
    const res = await fetch(`${API_BASE}/ai/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, orderId }),
    });
    if (!res.ok) throw new Error(`AI Query error: ${await res.text()}`);
    return res.json();
  },

  // Real Webhook Duplicate Simulation
  async simulateDuplicateWebhook(eventId?: string): Promise<{
    success: boolean;
    originalEventId: string;
    isDuplicate: boolean;
    actionTaken: string;
    message: string;
    firstProcessedAt: string;
    replayedAt: string;
    testedAgainst: string;
  }> {
    const res = await fetch(`${API_BASE}/webhooks/simulate-duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId }),
    });
    if (!res.ok) throw new Error(`Duplicate simulation error: ${await res.text()}`);
    return res.json();
  },

  // Dispute Evidence
  async getDisputes(): Promise<{ disputes: import('./types').DisputeEvidenceCase[] }> {
    const res = await fetch(`${API_BASE}/disputes`);
    if (!res.ok) throw new Error(`Disputes error: ${res.statusText}`);
    return res.json();
  },

  async updateDisputeChecklist(
    disputeId: string,
    itemId: string,
    isProvided: boolean
  ): Promise<{ dispute: import('./types').DisputeEvidenceCase }> {
    const res = await fetch(`${API_BASE}/disputes/${disputeId}/checklist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, isProvided }),
    });
    if (!res.ok) throw new Error(`Checklist update error: ${await res.text()}`);
    return res.json();
  },

  // Reports Summary
  async getReportSummary(): Promise<{ report: any }> {
    const res = await fetch(`${API_BASE}/reports/summary`);
    if (!res.ok) throw new Error(`Report error: ${res.statusText}`);
    return res.json();
  },
};
