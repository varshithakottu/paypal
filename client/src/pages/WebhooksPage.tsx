import React, { useState } from 'react';
import { PayPalWebhookEvent } from '../types';
import { 
  Webhook, 
  ShieldCheck, 
  ShieldAlert, 
  Ban, 
  Copy, 
  Check, 
  Code, 
  Lock, 
  CheckCircle2, 
  Layers,
  ArrowRight
} from 'lucide-react';

interface WebhooksPageProps {
  events: PayPalWebhookEvent[];
  onRefresh: () => void;
}

export const WebhooksPage: React.FC<WebhooksPageProps> = ({ events, onRefresh }) => {
  const [selectedEvent, setSelectedEvent] = useState<PayPalWebhookEvent | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const copyPayload = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <span>Webhook Ingestion & Idempotency Ledger</span>
          <span className="rounded-md bg-paypal-blue/20 px-2 py-0.5 text-xs font-mono font-bold text-paypal-accent border border-paypal-light/30">
            CRYPTOGRAPHIC AUDIT
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Every incoming PayPal transmission is cryptographically verified and guarded by persistent database deduplication locks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Events List */}
        <div className="lg:col-span-2 space-y-3">
          {events.length === 0 ? (
            <div className="rounded-xl border border-navy-700/60 bg-navy-900 p-12 text-center text-slate-400 font-mono text-xs">
              No webhook events logged yet. Execute a checkout or run a demo scenario to see live deliveries!
            </div>
          ) : (
            events.map((e) => {
              const isSelected = selectedEvent?.id === e.id;
              const isDuplicate = e.processing_status === 'DUPLICATE_IGNORED';
              const isFailedSig = e.signature_status === 'FAILED';

              return (
                <div
                  key={e.id}
                  onClick={() => setSelectedEvent(e)}
                  className={`rounded-xl border p-4 transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    isSelected
                      ? 'border-paypal-light bg-navy-800 shadow-glow-blue'
                      : 'border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 hover:border-navy-600'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="mt-0.5">
                      {isFailedSig ? (
                        <div className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30">
                          <ShieldAlert className="h-4 w-4" />
                        </div>
                      ) : isDuplicate ? (
                        <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30">
                          <Ban className="h-4 w-4" />
                        </div>
                      ) : (
                        <div className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                          <ShieldCheck className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-xs font-bold text-white">{e.event_type}</span>
                        {isDuplicate && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-mono text-amber-300 border border-amber-500/30">
                            DUPLICATE BLOCKED
                          </span>
                        )}
                        {isFailedSig && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-mono text-rose-300 border border-rose-500/30">
                            QUARANTINED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">{e.summary}</p>
                      <div className="text-[11px] font-mono text-slate-400 mt-1 flex items-center space-x-3">
                        <span>Event ID: {e.event_id}</span>
                        <span>{new Date(e.created_at).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>

                  <ArrowRight className="h-4 w-4 text-slate-400 self-center hidden sm:block" />
                </div>
              );
            })
          )}
        </div>

        {/* Right: Inspection Inspector Panel */}
        <div className="rounded-xl border border-navy-700/60 bg-navy-900 p-5 shadow-fintech h-fit sticky top-20">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2 border-b border-navy-700/60 pb-3">
            <Code className="h-4 w-4 text-paypal-accent" />
            <span>Transmission Inspector</span>
          </h3>

          {!selectedEvent ? (
            <div className="py-16 text-center text-slate-400 text-xs font-mono">
              Select an event from the ledger on the left to inspect cryptographic headers and raw payload JSON.
            </div>
          ) : (
            <div className="mt-4 space-y-4 text-xs font-mono">
              <div className="rounded-lg bg-navy-950 p-3 space-y-2 border border-navy-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Signature:</span>
                  <span className={selectedEvent.signature_status === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'}>
                    {selectedEvent.signature_status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Idempotency Lock:</span>
                  <span className={selectedEvent.processing_status === 'DUPLICATE_IGNORED' ? 'text-amber-400' : 'text-emerald-400'}>
                    {selectedEvent.processing_status}
                  </span>
                </div>
                {selectedEvent.failure_reason && (
                  <div className="pt-2 border-t border-navy-800 text-rose-300 text-[10px]">
                    Failure Reason: {selectedEvent.failure_reason}
                  </div>
                )}
              </div>

              {/* Cryptographic Transmission Headers */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-slate-400 font-bold uppercase text-[10px]">PayPal Headers</span>
                  <button
                    onClick={() => copyPayload(JSON.stringify(selectedEvent.raw_headers, null, 2), 'headers')}
                    className="text-[10px] text-paypal-accent hover:text-white flex items-center space-x-1"
                  >
                    {copied === 'headers' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied === 'headers' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="rounded-lg bg-navy-950 p-3 text-[10px] text-amber-300 overflow-x-auto max-h-40 border border-navy-800">
                  {JSON.stringify(selectedEvent.raw_headers, null, 2)}
                </pre>
              </div>

              {/* Raw JSON Body */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-slate-400 font-bold uppercase text-[10px]">Webhook Payload</span>
                  <button
                    onClick={() => copyPayload(JSON.stringify(selectedEvent.raw_payload, null, 2), 'payload')}
                    className="text-[10px] text-paypal-accent hover:text-white flex items-center space-x-1"
                  >
                    {copied === 'payload' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied === 'payload' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="rounded-lg bg-navy-950 p-3 text-[10px] text-emerald-300 overflow-x-auto max-h-60 border border-navy-800">
                  {JSON.stringify(selectedEvent.raw_payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
