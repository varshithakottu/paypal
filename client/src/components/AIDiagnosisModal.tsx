import React, { useState } from 'react';
import { AIDiagnosis, ReconciliationRecord } from '../types';
import { 
  Sparkles, 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  Cpu, 
  Lock, 
  Database, 
  FileCode, 
  Check, 
  RefreshCw 
} from 'lucide-react';
import { api } from '../api';

interface AIDiagnosisModalProps {
  reconciliation: ReconciliationRecord;
  diagnosis: AIDiagnosis | null;
  isOpen: boolean;
  onClose: () => void;
  onResolved: () => void;
}

export const AIDiagnosisModal: React.FC<AIDiagnosisModalProps> = ({
  reconciliation,
  diagnosis,
  isOpen,
  onClose,
  onResolved,
}) => {
  const [resolving, setResolving] = useState(false);
  const [resolveSuccess, setResolveSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExecuteSafeAction = async () => {
    if (!diagnosis) return;
    setResolving(true);
    setError(null);

    let actionToExecute: 'SYNC_WITH_PAYPAL' | 'MARK_RESOLVED_MANUAL' | 'VOID_ORDER' = 'MARK_RESOLVED_MANUAL';
    if (diagnosis.recommended_safe_action === 'SYNC_WITH_PAYPAL') {
      actionToExecute = 'SYNC_WITH_PAYPAL';
    } else if (diagnosis.recommended_safe_action === 'VOID_INTERNAL_ORDER') {
      actionToExecute = 'VOID_ORDER';
    }

    try {
      const res = await api.resolveReconciliation(reconciliation.id, actionToExecute);
      setResolveSuccess(res.message);
      setTimeout(() => {
        onResolved();
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to execute safe resolution');
    } finally {
      setResolving(false);
    }
  };

  const getSourceBadge = (source: string) => {
    switch (source) {
      case 'PAYPAL_API':
        return { label: 'PayPal REST v2', icon: ShieldCheck, color: 'text-paypal-accent bg-paypal-blue/20 border-paypal-light/30' };
      case 'INTERNAL_DB':
        return { label: 'Merchant Order Ledger', icon: Database, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' };
      case 'WEBHOOK_HEADER':
        return { label: 'RSA Signature Header', icon: Lock, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' };
      default:
        return { label: 'Idempotency Lock', icon: FileCode, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-navy-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl rounded-2xl border border-navy-700 bg-gradient-to-b from-navy-850 to-navy-900 p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-navy-700/60 pb-4">
          <div className="flex items-center space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-paypal-blue text-white shadow-glow-purple">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Evidence-Grounded AI Copilot
                </h3>
                <span className="rounded-full bg-purple-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-purple-300 border border-purple-500/30">
                  {diagnosis?.provider_model || 'Grounded Forensics'}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Reconciliation Target: {reconciliation.order_id.substring(0, 12)}... | Discrepancy: {reconciliation.discrepancy_type}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        {!diagnosis ? (
          <div className="py-12 text-center text-slate-400">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-paypal-accent mb-3" />
            <p className="text-sm font-medium">Gathering evidence vectors and running forensic evaluation...</p>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Disclaimer pill */}
            <div className="rounded-lg bg-navy-950/80 px-3.5 py-2 border border-navy-800 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center space-x-1.5">
                <Lock className="h-3.5 w-3.5 text-paypal-accent" />
                <span>Deterministic Execution Rule: AI does NOT execute payments. All actions require deterministic backend verification.</span>
              </span>
              <span className="font-mono text-emerald-400 font-bold ml-2">
                Confidence: {(diagnosis.confidence_score * 100).toFixed(0)}%
              </span>
            </div>

            {/* Diagnosis Title & Root Cause */}
            <div className="rounded-xl border border-navy-700/80 bg-navy-950/50 p-4">
              <h4 className="text-sm font-bold text-white mb-2 flex items-center space-x-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <span>{diagnosis.diagnosis_title}</span>
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed font-sans">
                {diagnosis.root_cause_analysis}
              </p>
            </div>

            {/* Verified Evidence Matrix */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono mb-2.5">
                Verified Evidence Ledger (Zero Hallucination Grounding)
              </h4>
              <div className="space-y-2">
                {diagnosis.verified_evidence.map((item, idx) => {
                  const badge = getSourceBadge(item.source);
                  const Icon = badge.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start space-x-3 rounded-lg border border-navy-700/60 bg-navy-800/40 p-2.5 text-xs"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="text-slate-200 font-medium">{item.claim}</p>
                      </div>
                      <span className={`inline-flex items-center space-x-1 rounded px-2 py-0.5 text-[10px] font-mono border ${badge.color}`}>
                        <Icon className="h-3 w-3" />
                        <span>{badge.label}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recommended Safe Next Action */}
            <div className="rounded-xl border border-paypal-blue/40 bg-gradient-to-br from-paypal-blue/15 to-navy-900 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-paypal-accent">
                    Recommended Deterministic Action
                  </span>
                  <h4 className="text-sm font-bold text-white font-mono mt-0.5">
                    {diagnosis.recommended_safe_action}
                  </h4>
                  <p className="text-xs text-slate-300 mt-1">
                    {diagnosis.recommended_safe_action === 'SYNC_WITH_PAYPAL' &&
                      'Synchronize internal order to CAPTURED based on verified PayPal REST v2 API confirmation.'}
                    {diagnosis.recommended_safe_action === 'MANUAL_ESCROW_REVIEW' &&
                      'Do not dispatch goods. Amount paid ($' + (reconciliation.paypal_amount || 0) + ') does not match cart total ($' + reconciliation.internal_amount + ').'}
                    {diagnosis.recommended_safe_action === 'QUARANTINE_WEBHOOK' &&
                      'Discard unverified payload. RSA public certificate check failed. Order ledger remains protected.'}
                  </p>
                </div>

                {/* Execution Button */}
                {reconciliation.severity !== 'RESOLVED' && (
                  <button
                    onClick={handleExecuteSafeAction}
                    disabled={resolving || Boolean(resolveSuccess)}
                    className="flex-shrink-0 flex items-center justify-center space-x-2 rounded-lg bg-paypal-blue hover:bg-paypal-light text-white px-4 py-2 text-xs font-bold shadow-glow-blue active:scale-95 transition-all disabled:opacity-50"
                  >
                    {resolving ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Executing...</span>
                      </>
                    ) : resolveSuccess ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Resolved</span>
                      </>
                    ) : (
                      <>
                        <span>Execute Safe Action</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>

              {resolveSuccess && (
                <div className="mt-3 rounded-lg bg-emerald-500/20 border border-emerald-500/40 p-2.5 text-xs text-emerald-300 font-mono">
                  {resolveSuccess}
                </div>
              )}

              {error && (
                <div className="mt-3 rounded-lg bg-rose-500/20 border border-rose-500/40 p-2.5 text-xs text-rose-300 font-mono">
                  {error}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
