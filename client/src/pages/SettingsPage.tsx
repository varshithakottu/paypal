import React from 'react';
import { ConfigStatus } from '../types';
import { api } from '../api';
import { 
  Sliders, 
  ShieldCheck, 
  Key, 
  Sparkles, 
  Database, 
  CheckCircle2, 
  AlertTriangle, 
  Server,
  FileText,
  ExternalLink
} from 'lucide-react';

interface SettingsPageProps {
  config: ConfigStatus | null;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ config }) => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <span>Engine Configuration & Credentials</span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Review active PayPal REST v2 API credentials, AI reasoning providers, and storage engines.
        </p>
      </div>

      {/* Grid of status cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* PayPal Credentials Card */}
        <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-navy-700/60">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-paypal-blue/20 text-paypal-accent border border-paypal-light/30">
                <Key className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-white">PayPal REST API v2</h3>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              config?.paypal.isConfigured ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
            }`}>
              {config?.paypal.isConfigured ? 'LIVE SANDBOX CONNECTED' : 'HIGH-FIDELITY SIMULATOR'}
            </span>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Environment Mode:</span>
              <span className="text-white font-bold">{config?.paypal.mode.toUpperCase() || 'SANDBOX'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">REST Endpoint:</span>
              <span className="text-slate-300 truncate max-w-[200px]">{config?.paypal.endpoint}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Client ID Status:</span>
              <span className={config?.paypal.hasClientId ? 'text-emerald-400' : 'text-amber-400'}>
                {config?.paypal.hasClientId ? 'Supplied in .env' : 'Unset (Using Demo Sandbox)'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Webhook ID Status:</span>
              <span className={config?.paypal.hasWebhookId ? 'text-emerald-400' : 'text-amber-400'}>
                {config?.paypal.hasWebhookId ? 'Configured' : 'Unset (Using Demo Sandbox)'}
              </span>
            </div>
          </div>

          <div className="rounded-lg bg-navy-950 p-3 border border-navy-800 text-[11px] text-slate-300 leading-relaxed font-sans">
            To configure live PayPal Sandbox keys, add <code className="text-paypal-accent">PAYPAL_CLIENT_ID</code> and <code className="text-paypal-accent">PAYPAL_CLIENT_SECRET</code> to your server <code className="text-slate-200">.env</code> file.
          </div>
        </div>

        {/* AI Copilot Card */}
        <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-navy-700/60">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-bold text-white">AI Grounded Forensics</h3>
            </div>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              config?.ai.isConfigured ? 'bg-purple-500/20 text-purple-300' : 'bg-emerald-500/20 text-emerald-300'
            }`}>
              {config?.ai.isConfigured ? 'GOOGLE GEMINI ACTIVE' : 'GROUNDED RULES ACTIVE'}
            </span>
          </div>

          <div className="space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-400">Reasoning Provider:</span>
              <span className="text-white font-bold">{config?.ai.isConfigured ? 'Google Gemini API' : 'FlowGuard Forensics Engine'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Target Model:</span>
              <span className="text-purple-300">{config?.ai.model || 'gemini-2.5-flash'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Deterministic Guard:</span>
              <span className="text-emerald-400 font-bold">100% Zero-Hallucination Lock</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Payment Execution:</span>
              <span className="text-slate-300">Disabled (Human-In-The-Loop)</span>
            </div>
          </div>

          <div className="rounded-lg bg-navy-950 p-3 border border-navy-800 text-[11px] text-slate-300 leading-relaxed font-sans">
            Add <code className="text-purple-300">GEMINI_API_KEY</code> to <code className="text-slate-200">.env</code> to stream live multimodal Gemini reasoning, or leave blank to use the deterministic forensic rule engine.
          </div>
        </div>
      </div>

      {/* Storage and Architecture Information */}
      <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech space-y-4">
        <div className="flex items-center space-x-2 pb-3 border-b border-navy-700/60">
          <Database className="h-4 w-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Relational Persistence Architecture</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="rounded-lg bg-navy-950 p-3.5 border border-navy-800">
            <span className="text-slate-400 text-[10px]">Active Engine</span>
            <p className="text-white font-bold mt-1">{config?.storage.type || 'node:sqlite'}</p>
          </div>
          <div className="rounded-lg bg-navy-950 p-3.5 border border-navy-800">
            <span className="text-slate-400 text-[10px]">Idempotency Storage</span>
            <p className="text-emerald-400 font-bold mt-1">ACID Unique Constraints</p>
          </div>
          <div className="rounded-lg bg-navy-950 p-3.5 border border-navy-800">
            <span className="text-slate-400 text-[10px]">Production Support</span>
            <p className="text-paypal-accent font-bold mt-1">PostgreSQL Pool (Render/Supabase)</p>
          </div>
        </div>
      </div>

      {/* Webhook Endpoint Configuration Guide & Demo Reset */}
      <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-5 shadow-fintech space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-navy-700/60">
          <div className="flex items-center space-x-2">
            <Server className="h-4 w-4 text-paypal-accent" />
            <h3 className="text-sm font-bold text-white">PayPal Webhook Endpoint Configuration</h3>
          </div>
          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            HTTP POST LISTENER READY
          </span>
        </div>

        <div className="text-xs font-mono space-y-2 text-slate-300">
          <p className="font-sans text-slate-300 text-xs">
            In your PayPal Developer Dashboard, configure this Webhook URL under your App credentials to receive live sandbox notifications:
          </p>
          <div className="rounded-lg bg-navy-950 p-3 border border-navy-800 flex items-center justify-between">
            <code className="text-paypal-accent select-all">
              {window.location.origin}/api/webhooks/paypal
            </code>
            <span className="text-[10px] text-slate-500 uppercase">Auto-Resolved</span>
          </div>
          <p className="text-[11px] text-slate-400 font-sans">
            Recommended Events to Subscribe: <code className="text-slate-200">PAYMENT.CAPTURE.COMPLETED</code>, <code className="text-slate-200">CHECKOUT.ORDER.APPROVED</code>, <code className="text-slate-200">PAYMENT.CAPTURE.DENIED</code>
          </p>
        </div>

        <div className="pt-3 border-t border-navy-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-bold text-white">Demonstration Environment Controls</h4>
            <p className="text-[11px] text-slate-400 font-sans">
              Reset the database to pristine baseline demonstration data at any time.
            </p>
          </div>

          <button
            onClick={async () => {
              if (window.confirm('Reset FlowGuard AI to clean baseline demonstration data?')) {
                const res = await api.resetDemoData();
                alert(res.message);
                window.location.reload();
              }
            }}
            className="flex items-center space-x-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 px-3 py-1.5 text-xs font-semibold border border-rose-500/30 transition-all self-start sm:self-auto"
          >
            <span>Reset Demo Data</span>
          </button>
        </div>
      </div>
    </div>
  );
};
