import React, { useState } from 'react';
import { Order, PayPalWebhookEvent, ReconciliationRecord, AuditLog } from '../types';
import { 
  X, 
  ExternalLink, 
  Copy, 
  Check, 
  Receipt, 
  Clock, 
  ShieldCheck, 
  Layers, 
  FileJson, 
  Activity 
} from 'lucide-react';
import { ReconciliationBadge } from './ReconciliationBadge';

interface OrderDetailsDrawerProps {
  order: Order | null;
  events: PayPalWebhookEvent[];
  reconciliation: ReconciliationRecord | null;
  auditLogs: AuditLog[];
  isOpen: boolean;
  onClose: () => void;
  onOpenAI: (reconciliationId: string) => void;
}

export const OrderDetailsDrawer: React.FC<OrderDetailsDrawerProps> = ({
  order,
  events,
  reconciliation,
  auditLogs,
  isOpen,
  onClose,
  onOpenAI,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'events' | 'raw' | 'audit'>('overview');
  const [copied, setCopied] = useState<string | null>(null);

  if (!isOpen || !order) return null;

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl h-full bg-navy-900 border-l border-navy-700/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-navy-700/80 px-6 py-4 bg-navy-950/50">
          <div className="flex items-center space-x-3">
            <div className="rounded-lg bg-paypal-blue/20 p-2 text-paypal-accent border border-paypal-light/30">
              <Receipt className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-mono">
                {order.merchant_order_id}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Internal ID: {order.id.substring(0, 16)}...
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

        {/* Tab Navigation */}
        <div className="flex border-b border-navy-700/60 px-6 bg-navy-900/50">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'overview'
                ? 'border-paypal-accent text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('events')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'events'
                ? 'border-paypal-accent text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Webhooks ({events.length})
          </button>
          <button
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'audit'
                ? 'border-paypal-accent text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Audit Trail ({auditLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('raw')}
            className={`py-3 px-3 text-xs font-semibold border-b-2 transition-all ${
              activeTab === 'raw'
                ? 'border-paypal-accent text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            Raw Payloads
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Status and Discrepancy Alert */}
              {reconciliation && reconciliation.severity !== 'RESOLVED' && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400">
                        Active Discrepancy
                      </span>
                      <h4 className="text-sm font-bold text-white font-mono mt-0.5">
                        {reconciliation.discrepancy_type}
                      </h4>
                      <p className="text-xs text-slate-300 mt-1">
                        {reconciliation.evidence_summary?.description}
                      </p>
                    </div>
                    <button
                      onClick={() => onOpenAI(reconciliation.id)}
                      className="rounded-lg bg-gradient-to-r from-purple-600 to-paypal-blue px-3 py-1.5 text-xs font-bold text-white shadow-glow-purple hover:brightness-110 transition-all flex items-center space-x-1"
                    >
                      <span>AI Diagnosis</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Order Data Grid */}
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-navy-700/60 bg-navy-800/40 p-4 text-xs font-mono">
                <div>
                  <span className="text-slate-400 text-[11px]">Financial Total</span>
                  <p className="text-base font-bold text-white mt-0.5">
                    ${order.amount.toFixed(2)} {order.currency}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Internal Status</span>
                  <div className="mt-1">
                    <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold ${
                      order.status === 'CAPTURED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Customer Email</span>
                  <p className="text-slate-200 mt-0.5 truncate">{order.customer_email}</p>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Created At</span>
                  <p className="text-slate-200 mt-0.5">{new Date(order.created_at).toLocaleString()}</p>
                </div>
              </div>

              {/* PayPal Linked Identifiers */}
              <div className="rounded-xl border border-navy-700/60 bg-navy-800/40 p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                  PayPal REST v2 Linkage
                </h4>
                <div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">PayPal Order ID:</span>
                    <span className="text-paypal-accent flex items-center space-x-1">
                      <span>{order.paypal_order_id || 'Not Assigned'}</span>
                      {order.paypal_order_id && (
                        <button onClick={() => copyText(order.paypal_order_id!, 'pp_order')}>
                          <Copy className="h-3 w-3 text-slate-400 hover:text-white" />
                        </button>
                      )}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">PayPal Capture ID:</span>
                    <span className="text-slate-200 flex items-center space-x-1">
                      <span>{order.paypal_capture_id || 'Pending Settlement'}</span>
                      {order.paypal_capture_id && (
                        <button onClick={() => copyText(order.paypal_capture_id!, 'pp_cap')}>
                          <Copy className="h-3 w-3 text-slate-400 hover:text-white" />
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Reconciliation Status */}
              {reconciliation && (
                <div className="rounded-xl border border-navy-700/60 bg-navy-800/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                      Reconciliation State
                    </h4>
                    <ReconciliationBadge severity={reconciliation.severity} size="sm" />
                  </div>
                  <div className="text-xs font-mono space-y-1.5 text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Discrepancy:</span>
                      <span>{reconciliation.discrepancy_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">PayPal Status:</span>
                      <span>{reconciliation.paypal_status || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">PayPal Amount:</span>
                      <span>${(reconciliation.paypal_amount || 0).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'events' && (
            <div className="space-y-3">
              {events.length === 0 ? (
                <p className="text-xs text-slate-400 font-mono text-center py-8">
                  No webhook events received yet for this order.
                </p>
              ) : (
                events.map((e) => (
                  <div key={e.id} className="rounded-xl border border-navy-700/60 bg-navy-800/40 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-white">{e.event_type}</span>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                        e.processing_status === 'PROCESSED' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        {e.processing_status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{e.summary}</p>
                    <div className="text-[11px] font-mono text-slate-400 flex justify-between pt-1 border-t border-navy-700/50">
                      <span>ID: {e.event_id}</span>
                      <span>{new Date(e.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="space-y-3">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-slate-400 font-mono text-center py-8">
                  No audit logs recorded for this entity.
                </p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="rounded-lg border border-navy-700/40 bg-navy-950/40 p-3 text-xs font-mono">
                    <div className="flex items-center justify-between text-slate-300 font-semibold mb-1">
                      <span>{log.action}</span>
                      <span className="text-[10px] text-slate-400">{log.actor}</span>
                    </div>
                    <pre className="text-[10px] text-slate-400 overflow-x-auto p-2 bg-navy-900 rounded">
                      {JSON.stringify(log.details, null, 2)}
                    </pre>
                    <div className="mt-1 text-[10px] text-slate-500 text-right">
                      {new Date(log.created_at).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'raw' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-mono font-bold text-slate-400 mb-2">Order Record (DB)</h4>
                <pre className="rounded-xl border border-navy-700/60 bg-navy-950 p-3.5 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-60">
                  {JSON.stringify(order, null, 2)}
                </pre>
              </div>
              {reconciliation && (
                <div>
                  <h4 className="text-xs font-mono font-bold text-slate-400 mb-2">Reconciliation Record</h4>
                  <pre className="rounded-xl border border-navy-700/60 bg-navy-950 p-3.5 text-[11px] font-mono text-paypal-accent overflow-x-auto max-h-60">
                    {JSON.stringify(reconciliation, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
