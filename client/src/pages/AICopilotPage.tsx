import React, { useState } from 'react';
import { 
  Sparkles, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  Lock, 
  ExternalLink, 
  RefreshCw, 
  FileText,
  Database,
  Layers,
  ArrowRight
} from 'lucide-react';
import { AIQueryResponse } from '../types';
import { api } from '../api';

interface AICopilotPageProps {
  onRefreshData: () => void;
}

export const AICopilotPage: React.FC<AICopilotPageProps> = ({ onRefreshData }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AIQueryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const presetQueries = [
    'Why is this order still pending?',
    'Explain this webhook error.',
    'Show transactions requiring reconciliation.',
    'What should I check before retrying this request?',
    'Summarize today\'s reliability issues.',
    'What evidence supports this diagnosis?',
  ];

  const handleRunQuery = async (queryText: string) => {
    setQuery(queryText);
    setLoading(true);
    setError(null);
    try {
      const res = await api.queryIntelligence(queryText);
      setResponse(res.result);
    } catch (err: any) {
      setError(err.message || 'Failed to process AI query');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    handleRunQuery(query);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="rounded-2xl border border-navy-700 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 p-6 shadow-fintech">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 via-paypal-blue to-paypal-accent text-white shadow-glow-purple">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
                <span>FlowGuard Intelligence</span>
                <span className="rounded-md bg-purple-500/20 px-2 py-0.5 text-xs font-mono font-bold text-purple-300 border border-purple-500/30">
                  MERCHANT COPILOT
                </span>
              </h1>
              <p className="text-xs text-slate-300 mt-0.5 font-sans">
                Explain the issue. Verify the evidence. Find the next step.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono text-slate-400 bg-navy-950 p-2.5 rounded-xl border border-navy-800 self-start sm:self-auto">
            <Lock className="h-3.5 w-3.5 text-paypal-accent" />
            <span>Zero Speculative Hallucination Lock</span>
          </div>
        </div>
      </div>

      {/* Preset Prompt Pills */}
      <div>
        <label className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Preset Reliability Investigations
        </label>
        <div className="flex flex-wrap gap-2">
          {presetQueries.map((pq, idx) => (
            <button
              key={idx}
              onClick={() => handleRunQuery(pq)}
              disabled={loading}
              className="rounded-lg border border-navy-700/80 bg-navy-850 hover:bg-navy-800 hover:border-paypal-accent/40 text-slate-300 hover:text-white px-3 py-1.5 text-xs font-medium transition-all text-left disabled:opacity-50"
            >
              {pq}
            </button>
          ))}
        </div>
      </div>

      {/* Search / Query Input Box */}
      <form onSubmit={handleSubmit} className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ask FlowGuard AI to explain an order desync, webhook signature rejection, or safe retry..."
          className="w-full rounded-xl border border-navy-700 bg-navy-900 py-3.5 pl-4 pr-12 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-paypal-accent focus:outline-none focus:ring-1 focus:ring-paypal-accent shadow-fintech font-sans"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="absolute right-2.5 top-2.5 rounded-lg bg-paypal-blue hover:bg-paypal-light p-2 text-white shadow-glow-blue disabled:opacity-50 transition-all"
        >
          {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-mono text-rose-300">
          {error}
        </div>
      )}

      {/* Structured 7-Part Response Card */}
      {response && (
        <div className="rounded-2xl border border-navy-700 bg-navy-900 p-6 shadow-2xl space-y-5 animate-in fade-in duration-300">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-navy-700/60 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-paypal-accent">
                Forensic Investigation Analysis
              </span>
              <h3 className="text-base font-bold text-white font-mono mt-0.5">
                {response.query}
              </h3>
            </div>
            <span className="rounded-full bg-navy-950 px-2.5 py-1 text-[11px] font-mono text-purple-300 border border-navy-800">
              Provider: {response.provider}
            </span>
          </div>

          {/* Part 1: Short Explanation */}
          <div className="rounded-xl border border-navy-700/60 bg-navy-950 p-4">
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
              1. Executive Explanation
            </h4>
            <p className="text-sm font-semibold text-white leading-relaxed font-sans">
              {response.short_explanation}
            </p>
          </div>

          {/* Part 2: Supporting Verified Facts */}
          <div>
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-2">
              2. Supporting Verified Facts (Database & PayPal Ledgers)
            </h4>
            <div className="space-y-2">
              {response.supporting_verified_facts.map((fact, idx) => (
                <div
                  key={idx}
                  className="flex items-start space-x-2.5 rounded-lg border border-navy-700/60 bg-navy-850 p-2.5 text-xs"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span className="text-slate-200 flex-1 font-sans">{fact.claim}</span>
                  <span className="text-[10px] font-mono text-paypal-accent bg-paypal-blue/15 px-2 py-0.5 rounded border border-paypal-light/20">
                    {fact.source}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Part 3 & 4: References & Likely Cause */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                3. Relevant References
              </h4>
              <div className="text-xs font-mono text-slate-300 space-y-1">
                {response.relevant_references.order_id && (
                  <div>Order ID: <span className="text-paypal-accent">{response.relevant_references.order_id}</span></div>
                )}
                {response.relevant_references.reconciliation_id && (
                  <div>Reconciliation ID: <span className="text-purple-300">{response.relevant_references.reconciliation_id}</span></div>
                )}
                {response.relevant_references.event_ids && response.relevant_references.event_ids.length > 0 && (
                  <div>Events Count: <span className="text-emerald-400">{response.relevant_references.event_ids.length} Linked</span></div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 mb-1.5 flex items-center space-x-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>4. Likely Cause Hypothesis</span>
              </h4>
              <p className="text-xs text-slate-300 font-sans leading-relaxed">
                {response.likely_cause_hypothesis}
              </p>
            </div>
          </div>

          {/* Part 5 & 6: Recommended Action & Safety Limitations */}
          <div className="rounded-xl border border-paypal-blue/40 bg-gradient-to-br from-paypal-blue/15 to-navy-950 p-4 space-y-3">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-paypal-accent">
                5. Recommended Diagnostic Action
              </span>
              <p className="text-xs font-bold text-white font-sans mt-0.5">
                {response.recommended_diagnostic_action}
              </p>
            </div>

            <div className="pt-2 border-t border-navy-700/60">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
                6. Deterministic Safety Limitation
              </span>
              <p className="text-xs text-slate-300 font-sans mt-0.5">
                {response.safety_limitations}
              </p>
            </div>

            {/* Part 7: Documentation Reference Link */}
            <div className="pt-2 border-t border-navy-700/60 flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">7. PayPal Documentation Citation:</span>
              <a
                href={response.documentation_link}
                target="_blank"
                rel="noreferrer"
                className="text-paypal-accent hover:text-white flex items-center space-x-1"
              >
                <span>Official PayPal Docs</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
