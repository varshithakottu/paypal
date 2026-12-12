import React, { useState, useEffect, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { EventMonitorPage } from './pages/EventMonitorPage';
import { ReconciliationsPage } from './pages/ReconciliationsPage';
import { AICopilotPage } from './pages/AICopilotPage';
import { DisputeEvidencePage } from './pages/DisputeEvidencePage';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { DemoScenarioRunner } from './components/DemoScenarioRunner';
import { SettingsPage } from './pages/SettingsPage';
import { AIDiagnosisModal } from './components/AIDiagnosisModal';
import { OrderDetailsDrawer } from './components/OrderDetailsDrawer';
import { SandboxCheckoutModal } from './components/SandboxCheckoutModal';
import { 
  AnalyticsData, 
  Order, 
  PayPalWebhookEvent, 
  ReconciliationRecord, 
  ConfigStatus, 
  AIDiagnosis,
  AuditLog
} from './types';
import { api } from './api';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('landing');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reconciliations, setReconciliations] = useState<ReconciliationRecord[]>([]);
  const [events, setEvents] = useState<PayPalWebhookEvent[]>([]);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals & Drawers state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<{
    events: PayPalWebhookEvent[];
    reconciliation: ReconciliationRecord | null;
    auditLogs: AuditLog[];
  }>({ events: [], reconciliation: null, auditLogs: [] });

  const [aiReconciliation, setAiReconciliation] = useState<ReconciliationRecord | null>(null);
  const [aiDiagnosis, setAiDiagnosis] = useState<AIDiagnosis | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [analyticsData, ordersData, reconData, webhookData, configData] = await Promise.all([
        api.getAnalytics().catch(() => null),
        api.getOrders().catch(() => ({ orders: [] })),
        api.getReconciliations().catch(() => ({ reconciliations: [] })),
        api.getWebhooks().catch(() => ({ events: [] })),
        api.getConfigStatus().catch(() => null),
      ]);

      if (analyticsData) setAnalytics(analyticsData);
      if (ordersData) setOrders(ordersData.orders);
      if (reconData) setReconciliations(reconData.reconciliations);
      if (webhookData) setEvents(webhookData.events);
      if (configData) setConfig(configData);
    } catch (err) {
      console.error('Failed to load FlowGuard telemetry:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 6000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Handle Inspect Order
  const handleSelectOrder = async (order: Order) => {
    setSelectedOrder(order);
    try {
      const details = await api.getOrder(order.id);
      setSelectedOrderDetails({
        events: details.events || [],
        reconciliation: details.reconciliation,
        auditLogs: details.auditLogs || [],
      });
    } catch (err) {
      console.error('Failed to load order details:', err);
    }
  };

  // Handle AI Diagnosis Modal
  const handleOpenAI = async (reconciliationId: string) => {
    const recon = reconciliations.find((r) => r.id === reconciliationId);
    if (!recon) return;

    setAiReconciliation(recon);
    setAiDiagnosis(null);

    try {
      const res = await api.diagnose(reconciliationId);
      setAiDiagnosis(res.diagnosis);
    } catch (err) {
      console.error('Diagnosis failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        config={config}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
      />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'landing' && (
          <LandingPage
            onExploreDashboard={() => setActiveTab('dashboard')}
            onExploreDemo={() => setActiveTab('scenarios')}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardPage
            analytics={analytics}
            events={events}
            reconciliations={reconciliations}
            onRefresh={loadData}
            onOpenAI={handleOpenAI}
            onOpenReconciliations={() => setActiveTab('reconciliations')}
            onOpenScenarios={() => setActiveTab('scenarios')}
          />
        )}

        {activeTab === 'orders' && (
          <OrdersPage
            orders={orders}
            onSelectOrder={handleSelectOrder}
            onRefresh={loadData}
            onOpenCheckout={() => setIsCheckoutOpen(true)}
          />
        )}

        {activeTab === 'events' && (
          <EventMonitorPage events={events} onRefresh={loadData} />
        )}

        {activeTab === 'reconciliations' && (
          <ReconciliationsPage
            reconciliations={reconciliations}
            onRefresh={loadData}
            onOpenAI={handleOpenAI}
          />
        )}

        {activeTab === 'ai' && (
          <AICopilotPage onRefreshData={loadData} />
        )}

        {activeTab === 'disputes' && (
          <DisputeEvidencePage />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsReportsPage analytics={analytics} />
        )}

        {activeTab === 'scenarios' && (
          <DemoScenarioRunner
            onScenarioCompleted={loadData}
            onOpenAI={handleOpenAI}
          />
        )}

        {activeTab === 'settings' && <SettingsPage config={config} />}
      </main>

      {/* Footer */}
      <footer className="border-t border-navy-800/80 bg-navy-950/80 py-4 text-center text-xs text-slate-500 font-mono">
        FlowGuard AI &bull; PayPal AI Hackathon 2026 &bull; &ldquo;Every payment. Understood. Every workflow. In control.&rdquo;
      </footer>

      {/* Drawers and Modals */}
      {selectedOrder && (
        <OrderDetailsDrawer
          order={selectedOrder}
          events={selectedOrderDetails.events}
          reconciliation={selectedOrderDetails.reconciliation}
          auditLogs={selectedOrderDetails.auditLogs}
          isOpen={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          onOpenAI={handleOpenAI}
        />
      )}

      {aiReconciliation && (
        <AIDiagnosisModal
          reconciliation={aiReconciliation}
          diagnosis={aiDiagnosis}
          isOpen={Boolean(aiReconciliation)}
          onClose={() => setAiReconciliation(null)}
          onResolved={loadData}
        />
      )}

      <SandboxCheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderProcessed={loadData}
      />
    </div>
  );
};

export default App;
