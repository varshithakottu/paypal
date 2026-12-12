import React, { useState } from 'react';
import { 
  ShieldCheck, 
  ArrowRight, 
  Sparkles, 
  Layers, 
  Activity, 
  Lock, 
  Ban, 
  AlertTriangle, 
  RefreshCw, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight,
  Database,
  Cpu
} from 'lucide-react';

interface LandingPageProps {
  onExploreDashboard: () => void;
  onExploreDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onExploreDashboard,
  onExploreDemo,
}) => {
  const [selectedNode, setSelectedNode] = useState<string>('reconciliation');

  const architectureNodes = [
    {
      id: 'paypal',
      name: 'PayPal Sandbox REST v2',
      tag: 'Payment Gateway',
      description: 'Authorizes orders and dispatches signed asynchronous webhooks via OAuth2 Bearer token.',
      detail: 'Uses standard /v2/checkout/orders and /v2/checkout/orders/{id}/capture REST endpoints with server-side credentials.',
      status: 'Live & Sandbox Ready',
    },
    {
      id: 'webhook',
      name: 'Webhook Cryptographic Verifier',
      tag: 'Security Perimeter',
      description: 'Validates RSA-SHA256 digital signatures against PayPal public certificate authority.',
      detail: 'Checks paypal-auth-algo, paypal-cert-url, paypal-transmission-id, and paypal-transmission-sig to reject spoofed captures.',
      status: 'Quarantine Defense Active',
    },
    {
      id: 'idempotency',
      name: 'Persistent Idempotency Engine',
      tag: 'Data Integrity',
      description: 'Transactional deduplication with durable database unique constraints on event_id.',
      detail: 'Intercepts duplicate webhook storms (up to 25 retries) and records duplicate audit logs without repeating state transitions.',
      status: 'ACID Unique Lock',
    },
    {
      id: 'reconciliation',
      name: 'Multi-Vector Reconciliation Engine',
      tag: 'Ledger Audit',
      description: 'Continuous comparison between merchant internal orders and verified PayPal capture records.',
      detail: 'Detects amount tampering, cart total drift, missing webhook drops, and conflicting settlement states.',
      status: 'Automated Sweeps Active',
    },
    {
      id: 'ai',
      name: 'Evidence-Grounded AI Copilot',
      tag: 'Forensic Intelligence',
      description: 'Google Gemini 2.5 + Grounded Rule Engine providing zero-hallucination diagnostics.',
      detail: 'Cites verified facts only. AI never executes payments; all recovery actions are deterministic and require merchant confirmation.',
      status: 'Strict Grounding Lock',
    },
    {
      id: 'dashboard',
      name: 'Merchant Operations Center',
      tag: 'Command Shell',
      description: 'Complete operational visibility with transaction drawers, event timeline, and dispute organizer.',
      detail: 'FinTech dashboard optimized for high-volume merchants needing total clarity over payment workflows.',
      status: 'Real-Time Telemetry',
    },
  ];

  const activeNodeData = architectureNodes.find((n) => n.id === selectedNode) || architectureNodes[3];

  return (
    <div className="space-y-24 py-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-8 pb-12 text-center max-w-5xl mx-auto">
        {/* Glow backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-paypal-blue/15 blur-[120px] rounded-full pointer-events-none -z-10" />

        <div className="inline-flex items-center space-x-2 rounded-full bg-navy-850 px-3.5 py-1.5 border border-navy-700/80 shadow-fintech mb-6 animate-in fade-in duration-500">
          <span className="flex h-2 w-2 rounded-full bg-paypal-accent animate-ping" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-paypal-accent">
            PAYMENT OPERATIONS &middot; INTELLIGENCE &middot; RELIABILITY
          </span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight sm:leading-none">
          Every payment. <span className="bg-gradient-to-r from-paypal-accent via-blue-400 to-white bg-clip-text text-transparent">Understood.</span>
          <br className="hidden sm:inline" />
          {' '}Every workflow. <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-white bg-clip-text text-transparent">In control.</span>
        </h1>

        <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed font-sans">
          Monitor payment events, uncover workflow inconsistencies and turn confusing payment failures into evidence-based next steps with authentic PayPal integration and zero-hallucination AI diagnostics.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={onExploreDashboard}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 rounded-xl bg-gradient-to-r from-paypal-blue to-brand-paypal hover:brightness-110 px-6 py-3 text-sm font-bold text-white shadow-glow-blue active:scale-98 transition-all"
          >
            <span>Explore Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            onClick={onExploreDemo}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 rounded-xl bg-navy-850 hover:bg-navy-800 text-slate-200 hover:text-white px-6 py-3 text-sm font-semibold border border-navy-700 active:scale-98 transition-all"
          >
            <Sparkles className="h-4 w-4 text-paypal-accent" />
            <span>See How It Works (5 Scenarios)</span>
          </button>
        </div>

        {/* Interactive Technical Visualization */}
        <div className="mt-14 rounded-2xl border border-navy-700 bg-navy-900/90 p-6 shadow-2xl backdrop-blur-md text-left">
          <div className="flex items-center justify-between pb-4 border-b border-navy-700/60 mb-6">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
                  Interactive Reliability Architecture
                </h3>
                <span className="rounded bg-navy-950 px-2 py-0.5 text-[10px] font-mono text-slate-400 border border-navy-800">
                  CLICK ANY NODE TO INSPECT
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Trace a payment from PayPal authorization to durable reconciliation and grounded forensic analysis.
              </p>
            </div>
            <div className="hidden sm:flex items-center space-x-1.5 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/30">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Full Pipeline Active</span>
            </div>
          </div>

          {/* Workflow Nodes */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {architectureNodes.map((node, index) => {
              const isSelected = selectedNode === node.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedNode(node.id)}
                  className={`relative p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-paypal-accent bg-gradient-to-b from-navy-800 to-navy-850 shadow-glow-blue scale-102 ring-1 ring-paypal-accent'
                      : 'border-navy-700/80 bg-navy-950/60 hover:border-navy-600 hover:bg-navy-900'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono font-bold text-slate-400">
                      0{index + 1}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-paypal-accent" />
                  </div>
                  <h4 className="text-xs font-bold text-white leading-tight font-mono">
                    {node.name}
                  </h4>
                  <span className="text-[10px] text-paypal-accent mt-2 font-mono truncate">
                    {node.tag}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Node Inspector Detail Panel */}
          <div className="mt-5 rounded-xl border border-navy-700/80 bg-navy-950 p-4 font-mono text-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-800 pb-2">
              <span className="text-paypal-accent font-bold">
                COMPONENT INSPECTION: {activeNodeData.name}
              </span>
              <span className="text-emerald-400 text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {activeNodeData.status}
              </span>
            </div>
            <p className="text-slate-200 font-sans text-xs leading-relaxed">
              {activeNodeData.description}
            </p>
            <p className="text-slate-400 text-[11px] pt-1">
              <strong>Technical Implementation:</strong> {activeNodeData.detail}
            </p>
          </div>
        </div>
      </section>

      {/* The Problem Section */}
      <section className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-mono font-bold text-rose-400 uppercase tracking-wider">
            THE RELIABILITY GAP
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Why Payment Workflows Break in Production
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Modern asynchronous payment gateways deliver incredible flexibility, but create critical failure modes that leave merchants blind.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-3">
            <div className="rounded-lg bg-rose-500/15 text-rose-400 p-2.5 w-fit border border-rose-500/30">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Silent Webhook Drops</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Customer card is charged on PayPal, but network packets drop in transit. The merchant order remains stranded in PENDING, resulting in unfulfilled goods and angry chargebacks.
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-3">
            <div className="rounded-lg bg-amber-500/15 text-amber-400 p-2.5 w-fit border border-amber-500/30">
              <Ban className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Duplicate Webhook Storms</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Payment gateways retry notifications up to 25 times upon server latency. Without durable database locks, merchants double-fulfill orders or deduct inventory twice.
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-3">
            <div className="rounded-lg bg-purple-500/15 text-purple-400 p-2.5 w-fit border border-purple-500/30">
              <Activity className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Cart Amount Drift & Tamper</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Client-side scripts manipulate payment payloads before authorization. PayPal settles $19.00 while the merchant expected $199.00, causing silent revenue leakage.
            </p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-3">
            <div className="rounded-lg bg-blue-500/15 text-blue-400 p-2.5 w-fit border border-blue-500/30">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-bold text-white">Cryptographic Spoofing</h3>
            <p className="text-xs text-slate-400 leading-relaxed font-sans">
              Malicious actors send forged POST requests to webhook endpoints attempting to fake payment confirmations. Without RSA public key validation, fraud succeeds.
            </p>
          </div>
        </div>
      </section>

      {/* How FlowGuard Works */}
      <section className="max-w-6xl mx-auto rounded-2xl border border-navy-700 bg-gradient-to-b from-navy-900 via-navy-850 to-navy-900 p-8 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <span className="text-xs font-mono font-bold text-paypal-accent uppercase tracking-wider">
              HOW FLOWGUARD PROTECTS MERCHANTS
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Deterministic Verification Meets Evidence-Grounded AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
              FlowGuard combines ironclad database idempotency with multi-vector reconciliation. When an anomaly occurs, our AI copilot analyzes verified transmission logs and proposes deterministic, safe recovery actions.
            </p>

            <ul className="space-y-3 pt-2 text-xs font-sans text-slate-300">
              <li className="flex items-start space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span><strong>Persistent ACID Idempotency:</strong> Database unique constraints intercept duplicate retries without double-billing.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span><strong>Zero-Hallucination AI Copilot:</strong> Strictly cites verified database records; never invents imaginary transactions.</span>
              </li>
              <li className="flex items-start space-x-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span><strong>Human-in-the-Loop Safe Recovery:</strong> AI suggests actions, but only deterministic backend code executes updates.</span>
              </li>
            </ul>

            <div className="pt-3">
              <button
                onClick={onExploreDashboard}
                className="flex items-center space-x-2 rounded-lg bg-paypal-blue hover:bg-paypal-light text-white px-4 py-2.5 text-xs font-bold shadow-glow-blue transition-all"
              >
                <span>Launch FlowGuard Platform</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-navy-700/80 bg-navy-950 p-5 font-mono text-xs space-y-3 shadow-fintech">
            <div className="flex items-center justify-between text-slate-400 text-[11px] pb-2 border-b border-navy-800">
              <span className="text-paypal-accent font-bold">RELIABILITY GUARANTEES</span>
              <span>STANDARDS COMPLIANT</span>
            </div>
            <div className="space-y-2 text-[11px] text-slate-300">
              <div className="flex justify-between p-2 rounded bg-navy-900 border border-navy-800">
                <span className="text-slate-400">PayPal REST API:</span>
                <span className="text-white">v2 Orders & Payments</span>
              </div>
              <div className="flex justify-between p-2 rounded bg-navy-900 border border-navy-800">
                <span className="text-slate-400">Cryptographic Auth:</span>
                <span className="text-emerald-400">RSA-SHA256 Public Cert</span>
              </div>
              <div className="flex justify-between p-2 rounded bg-navy-900 border border-navy-800">
                <span className="text-slate-400">Idempotency Lock:</span>
                <span className="text-emerald-400">Hardware Unique Constraints</span>
              </div>
              <div className="flex justify-between p-2 rounded bg-navy-900 border border-navy-800">
                <span className="text-slate-400">AI Reasoning:</span>
                <span className="text-purple-300">Google Gemini 2.5 + Grounded Rules</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
