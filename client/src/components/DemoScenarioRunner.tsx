import React, { useState } from 'react';
import { DemoScenarioResult } from '../types';
import { 
  PlayCircle, 
  CheckCircle2, 
  AlertTriangle, 
  Ban, 
  ShieldAlert, 
  Sparkles, 
  ArrowRight, 
  RefreshCw, 
  RotateCcw,
  Layers,
  Clock
} from 'lucide-react';
import { api } from '../api';

interface DemoScenarioRunnerProps {
  onScenarioCompleted: () => void;
  onOpenAI: (reconciliationId: string) => void;
}

export const DemoScenarioRunner: React.FC<DemoScenarioRunnerProps> = ({
  onScenarioCompleted,
  onOpenAI,
}) => {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<DemoScenarioResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const scenarios = [
    {
      id: 'happy-path',
      title: 'Clean Sandbox Payment Flow',
      badge: 'Success Flow',
      badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
      description: 'Creates sandbox order, captures via PayPal REST v2, validates webhook signature, and completes 100% reconciliation.',
      icon: CheckCircle2,
    },
    {
      id: 'duplicate-storm',
      title: 'Duplicate Webhook Storm (3x Replay)',
      badge: 'Idempotency & Deduplication',
      badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
      description: 'Simulates network retry storm with 3 identical webhook deliveries. FlowGuard idempotency engine blocks duplicates safely.',
      icon: Ban,
    },
    {
      id: 'missing-webhook',
      title: 'Silent Webhook Drop / Desync',
      badge: 'Desync Recovery',
      badgeColor: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
      description: 'PayPal captures funds, but webhook packet drops in transit. AI Copilot detects stranded order and enables 1-click safe sync.',
      icon: AlertTriangle,
    },
    {
      id: 'amount-mismatch',
      title: 'Cart Tampering / Amount Mismatch',
      badge: 'Fraud & Financial Protection',
      badgeColor: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
      description: 'Merchant ledger expected $199.00, but client-manipulated capture authorized $19.00. FlowGuard flags the $180 deficit.',
      icon: AlertTriangle,
    },
    {
      id: 'spoofed-webhook',
      title: 'Signature Spoofing Quarantine',
      badge: 'Security & Public Key Auth',
      badgeColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
      description: 'Incoming fake webhook with spoofed RSA signature is quarantined. Order ledger remains untouched and protected.',
      icon: ShieldAlert,
    },
  ];

  const handleRunScenario = async (scenarioId: string) => {
    setRunningId(scenarioId);
    setError(null);
    try {
      const res = await api.runScenario(scenarioId);
      setActiveResult(res.scenario);
      onScenarioCompleted();
    } catch (err: any) {
      setError(err.message || 'Failed to execute scenario');
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-navy-700 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 p-6 shadow-fintech">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="rounded-md bg-paypal-accent/20 px-2 py-0.5 text-xs font-mono font-bold text-paypal-accent border border-paypal-accent/30">
                SYNTHETIC DEMONSTRATION MODE
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Isolated Sandbox Scenarios
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-white tracking-tight mt-1">
              Interactive Payment Reliability Sandbox
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Test FlowGuard AI’s resilience against real-world payment edge cases. Each scenario executes persistent database transactions, cryptographic validation, and grounded AI forensics.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono text-slate-400 bg-navy-950 p-2.5 rounded-xl border border-navy-800">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Deterministic Execution Engine Ready</span>
          </div>
        </div>
      </div>

      {/* Scenario Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scenarios.map((sc) => {
          const Icon = sc.icon;
          const isRunning = runningId === sc.id;
          const isSelected = activeResult?.scenarioId === sc.id;

          return (
            <div
              key={sc.id}
              className={`group relative rounded-xl border p-5 transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-paypal-light/60 bg-gradient-to-b from-navy-800 to-navy-850 shadow-glow-blue'
                  : 'border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 hover:border-navy-600'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold border ${sc.badgeColor}`}>
                    {sc.badge}
                  </span>
                  <div className="rounded-lg bg-navy-800 p-1.5 text-slate-400 group-hover:text-white transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <h3 className="text-sm font-bold text-white mt-3 group-hover:text-paypal-accent transition-colors">
                  {sc.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  {sc.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-navy-700/50 flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-500">
                  {isRunning ? 'Simulating...' : isSelected ? 'Active Result' : 'Ready'}
                </span>
                <button
                  onClick={() => handleRunScenario(sc.id)}
                  disabled={isRunning}
                  className="flex items-center space-x-1.5 rounded-lg bg-paypal-blue hover:bg-paypal-light text-white px-3 py-1.5 text-xs font-semibold shadow-glow-blue active:scale-95 transition-all disabled:opacity-50"
                >
                  {isRunning ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="h-3.5 w-3.5" />
                      <span>Run Scenario</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Scenario Journey Timeline */}
      {activeResult && (
        <div className="rounded-2xl border border-navy-700 bg-navy-900 p-6 shadow-fintech space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-navy-700/60 pb-3">
            <div>
              <span className="text-[10px] font-mono uppercase font-bold text-paypal-accent">
                Demonstration Output
              </span>
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Journey: {activeResult.name}</span>
                <span className="text-xs font-mono text-slate-400">({activeResult.merchantOrderId})</span>
              </h3>
            </div>

            <div className="flex items-center space-x-3 text-xs font-mono">
              <span className="text-slate-400">Events: <strong className="text-white">{activeResult.eventsSent}</strong></span>
              <span className="text-slate-400">Duplicates Blocked: <strong className="text-amber-400">{activeResult.duplicateEventsIgnored}</strong></span>
              <span className="text-slate-400">Status: <strong className={activeResult.severity === 'RESOLVED' ? 'text-emerald-400' : 'text-rose-400'}>{activeResult.reconciliationStatus}</strong></span>
            </div>
          </div>

          {/* Timeline steps */}
          <div className="space-y-3 pt-2">
            {activeResult.timeline.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start space-x-3 rounded-lg border border-navy-700/50 bg-navy-950/60 p-3 text-xs"
              >
                <div className="mt-0.5 flex-shrink-0">
                  {step.status === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {step.status === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-400" />}
                  {step.status === 'error' && <ShieldAlert className="h-4 w-4 text-rose-400" />}
                  {step.status === 'info' && <Clock className="h-4 w-4 text-blue-400" />}
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-200">{step.step}</span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {new Date(step.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-300 font-sans">{step.message}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setActiveResult(null)}
              className="text-xs text-slate-400 hover:text-white flex items-center space-x-1 font-mono"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Timeline</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
