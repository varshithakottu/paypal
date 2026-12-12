import React, { useState } from 'react';
import { ReconciliationRecord } from '../types';
import { 
  AlertTriangle, 
  Sparkles, 
  RefreshCw, 
  CheckCircle2, 
  ShieldAlert, 
  Filter, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { ReconciliationBadge } from '../components/ReconciliationBadge';
import { api } from '../api';

interface ReconciliationsPageProps {
  reconciliations: ReconciliationRecord[];
  onRefresh: () => void;
  onOpenAI: (reconciliationId: string) => void;
}

export const ReconciliationsPage: React.FC<ReconciliationsPageProps> = ({
  reconciliations,
  onRefresh,
  onOpenAI,
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [sweeping, setSweeping] = useState(false);
  const [sweepResult, setSweepResult] = useState<string | null>(null);

  const filtered = reconciliations.filter((r) => {
    if (severityFilter === 'ACTIVE') return r.severity !== 'RESOLVED';
    if (severityFilter !== 'ALL') return r.severity === severityFilter;
    return true;
  });

  const handleSweep = async () => {
    setSweeping(true);
    setSweepResult(null);
    try {
      const res = await api.triggerReconciliationSweep();
      setSweepResult(`Sweep finished: ${res.checked} orders examined, ${res.discrepanciesFound} discrepancies flagged.`);
      onRefresh();
    } catch (err: any) {
      setSweepResult(`Sweep error: ${err.message}`);
    } finally {
      setSweeping(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <span>Payment Discrepancy Explorer</span>
            <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-mono font-bold text-amber-400 border border-amber-500/30">
              RECONCILIATION ENGINE
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Cross-checks internal merchant orders against verified PayPal captures and webhook deliveries.
          </p>
        </div>

        <button
          onClick={handleSweep}
          disabled={sweeping}
          className="flex items-center space-x-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white px-3.5 py-2 text-xs font-semibold border border-navy-700 active:scale-95 transition-all self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${sweeping ? 'animate-spin' : ''}`} />
          <span>{sweeping ? 'Running Sweep...' : 'Trigger Automated Sweep'}</span>
        </button>
      </div>

      {sweepResult && (
        <div className="rounded-xl bg-navy-900 border border-paypal-light/30 p-3 text-xs font-mono text-paypal-accent flex items-center justify-between">
          <span>{sweepResult}</span>
          <button onClick={() => setSweepResult(null)} className="text-slate-400 hover:text-white">&times;</button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-navy-700/60 bg-navy-850 p-2 text-xs">
        {[
          { id: 'ACTIVE', label: 'Active Discrepancies' },
          { id: 'ALL', label: 'All Records' },
          { id: 'CRITICAL', label: 'Critical' },
          { id: 'HIGH', label: 'High' },
          { id: 'RESOLVED', label: 'Resolved' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSeverityFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              severityFilter === tab.id
                ? 'bg-paypal-blue text-white shadow-glow-blue'
                : 'text-slate-400 hover:bg-navy-800 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Discrepancy Cards / Table */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-navy-700/60 bg-navy-900 p-12 text-center text-slate-400">
            <ShieldCheck className="h-10 w-10 text-emerald-400 mx-auto mb-3 opacity-90" />
            <h3 className="text-sm font-bold text-white">No Discrepancies in This Category</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              All payment ledgers and webhook logs match expectations. Run a demo scenario to simulate anomalies!
            </p>
          </div>
        ) : (
          filtered.map((recon) => {
            const isResolved = recon.severity === 'RESOLVED';

            return (
              <div
                key={recon.id}
                className={`rounded-xl border p-5 shadow-fintech transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isResolved
                    ? 'border-navy-700/60 bg-navy-900/60'
                    : 'border-amber-500/30 bg-gradient-to-r from-navy-850 via-navy-900 to-navy-850 hover:border-amber-500/50'
                }`}
              >
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ReconciliationBadge severity={recon.severity} />
                    <ReconciliationBadge type={recon.discrepancy_type} />
                    <span className="font-mono text-xs text-slate-400">
                      Target Order: <strong className="text-slate-200">{recon.order_id.substring(0, 8)}...</strong>
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 font-sans leading-relaxed">
                    {recon.evidence_summary?.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] font-mono text-slate-400 pt-1 border-t border-navy-700/40">
                    <span>
                      Internal Ledger: <strong className="text-white">${recon.internal_amount.toFixed(2)} {recon.currency}</strong> ({recon.internal_status})
                    </span>
                    <span>
                      PayPal Verified: <strong className="text-paypal-accent">${(recon.paypal_amount || 0).toFixed(2)}</strong> ({recon.paypal_status || 'UNKNOWN'})
                    </span>
                    <span>
                      Updated: {new Date(recon.updated_at).toLocaleTimeString()}
                    </span>
                  </div>
                </div>

                {/* Right Action */}
                <div className="flex-shrink-0 flex items-center space-x-2">
                  <button
                    onClick={() => onOpenAI(recon.id)}
                    className="flex items-center space-x-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-paypal-blue hover:brightness-110 text-white px-3.5 py-2 text-xs font-bold shadow-glow-purple active:scale-95 transition-all"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>AI Forensic Diagnosis</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
