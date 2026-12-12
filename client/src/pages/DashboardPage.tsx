import React from 'react';
import { 
  DollarSign, 
  AlertTriangle, 
  ShieldCheck, 
  Ban, 
  ArrowUpRight, 
  RefreshCw,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { AnalyticsData, PayPalWebhookEvent, ReconciliationRecord } from '../types';
import { MetricCard } from '../components/MetricCard';
import { TrendsChart } from '../components/TrendsChart';
import { PaymentEventTimeline } from '../components/PaymentEventTimeline';
import { ReconciliationBadge } from '../components/ReconciliationBadge';

interface DashboardPageProps {
  analytics: AnalyticsData | null;
  events: PayPalWebhookEvent[];
  reconciliations: ReconciliationRecord[];
  onRefresh: () => void;
  onOpenAI: (reconciliationId: string) => void;
  onOpenReconciliations: () => void;
  onOpenScenarios: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  analytics,
  events,
  reconciliations,
  onRefresh,
  onOpenAI,
  onOpenReconciliations,
  onOpenScenarios,
}) => {
  const settled = analytics?.orders?.settled_volume || 0;
  const totalVolume = analytics?.orders?.total_volume || 0;
  const activeDiscrepancies = analytics?.reconciliations?.active_discrepancies || 0;
  const duplicatesBlocked = analytics?.webhooks?.duplicates_blocked || 0;
  const verifiedWebhooks = analytics?.webhooks?.verified_count || 0;
  const totalWebhooks = analytics?.webhooks?.total_webhooks || 1;
  const webhookHealth = totalWebhooks > 0 ? Math.round((verifiedWebhooks / totalWebhooks) * 100) : 100;

  const urgentReconciliations = reconciliations.filter(r => r.severity !== 'RESOLVED');

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Payment Reliability Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Continuous reconciliation, persistent idempotency, and evidence-grounded AI forensics.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenScenarios}
            className="flex items-center space-x-1.5 rounded-lg bg-paypal-accent/15 hover:bg-paypal-accent/25 text-paypal-accent px-3 py-2 text-xs font-bold border border-paypal-accent/30 transition-all"
          >
            <Sparkles className="h-4 w-4" />
            <span>Demo Scenarios</span>
          </button>
          <button
            onClick={onRefresh}
            className="flex items-center space-x-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-300 hover:text-white px-3 py-2 text-xs font-semibold border border-navy-700 transition-all"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Settled Volume"
          value={`$${Number(settled).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`Across ${analytics?.orders?.captured_count || 0} verified captures`}
          icon={DollarSign}
          badge="SETTLED"
          badgeVariant="success"
          glowColor="green"
        />

        <MetricCard
          title="Active Discrepancies"
          value={activeDiscrepancies}
          subtitle={activeDiscrepancies > 0 ? `${activeDiscrepancies} payments need review` : 'All ledgers synchronized'}
          icon={AlertTriangle}
          badge={activeDiscrepancies > 0 ? 'ATTENTION' : 'CLEAN'}
          badgeVariant={activeDiscrepancies > 0 ? 'danger' : 'success'}
          glowColor={activeDiscrepancies > 0 ? 'amber' : 'green'}
        />

        <MetricCard
          title="Duplicates Blocked"
          value={duplicatesBlocked}
          subtitle="Idempotency lock protected"
          icon={Ban}
          badge="ZERO RE-BILLING"
          badgeVariant="info"
          glowColor="blue"
        />

        <MetricCard
          title="Webhook Signature Health"
          value={`${webhookHealth}%`}
          subtitle={`${verifiedWebhooks} verified / ${analytics?.webhooks?.failed_signatures || 0} quarantined`}
          icon={ShieldCheck}
          badge="RSA SHA256"
          badgeVariant="purple"
          glowColor="purple"
        />
      </div>

      {/* Middle Section: Trends Chart & Active Discrepancies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TrendsChart data={analytics?.trends || []} />
        </div>

        {/* Priority Discrepancy Action List */}
        <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-navy-700/60">
              <h3 className="text-base font-semibold text-white flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>Discrepancy Queue</span>
              </h3>
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-400 font-bold border border-amber-500/30">
                {urgentReconciliations.length} Active
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {urgentReconciliations.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs font-mono">
                  <ShieldCheck className="h-8 w-8 text-emerald-400 mx-auto mb-2 opacity-80" />
                  <span>Zero reconciliation discrepancies detected. Ledgers are in 100% agreement.</span>
                </div>
              ) : (
                urgentReconciliations.slice(0, 3).map((recon) => (
                  <div
                    key={recon.id}
                    className="rounded-lg border border-navy-700/60 bg-navy-950/50 p-3 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-white text-[11px] truncate max-w-[140px]">
                        Order {recon.order_id.substring(0, 8)}...
                      </span>
                      <ReconciliationBadge severity={recon.severity} size="sm" />
                    </div>
                    <p className="text-slate-300 text-[11px] font-sans line-clamp-2">
                      {recon.evidence_summary?.description}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] font-mono text-slate-400">
                        Type: {recon.discrepancy_type}
                      </span>
                      <button
                        onClick={() => onOpenAI(recon.id)}
                        className="flex items-center space-x-1 rounded bg-gradient-to-r from-purple-600 to-paypal-blue px-2 py-1 text-[10px] font-bold text-white shadow-glow-purple hover:brightness-110"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>AI Diagnosis</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={onOpenReconciliations}
            className="mt-4 w-full rounded-lg border border-navy-700 py-2 text-center text-xs font-semibold text-slate-300 hover:bg-navy-800 hover:text-white transition-colors"
          >
            View All Discrepancies &rarr;
          </button>
        </div>
      </div>

      {/* Bottom Section: Payment Event Timeline */}
      <PaymentEventTimeline events={events} />
    </div>
  );
};
