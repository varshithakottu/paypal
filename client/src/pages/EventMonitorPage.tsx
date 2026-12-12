import React, { useState } from 'react';
import { PayPalWebhookEvent } from '../types';
import { 
  Webhook, 
  ShieldCheck, 
  ShieldAlert, 
  Ban, 
  Copy, 
  Check, 
  RefreshCw, 
  Play, 
  Clock, 
  Code, 
  Activity, 
  ArrowRight 
} from 'lucide-react';
import { api } from '../api';

interface EventMonitorPageProps {
  events: PayPalWebhookEvent[];
  onRefresh: () => void;
}

export const EventMonitorPage: React.FC<EventMonitorPageProps> = ({ events, onRefresh }) => {
  const [selectedEvent, setSelectedEvent] = useState<PayPalWebhookEvent | null>(events[0] || null);
  const [simulatingDup, setSimulatingDup] = useState(false);
  const [duplicateTestResult, setDuplicateTestResult] = useState<any | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const handleSimulateDuplicate = async (targetEventId?: string) => {
    setSimulatingDup(true);
    setDuplicateTestResult(null);
    try {
      const res = await api.simulateDuplicateWebhook(targetEventId);
      setDuplicateTestResult(res);
      onRefresh();
    } catch (err: any) {
      alert(`Duplicate test failed: ${err.message}`);
    } finally {
      setSimulatingDup(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <span>Event Monitor & Ingestion Workspace</span>
            <span className="rounded-md bg-paypal-blue/20 px-2 py-0.5 text-xs font-mono font-bold text-paypal-accent border border-paypal-light/30">
              IDEMPOTENCY LOG
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Monitor real-time asynchronous PayPal webhook deliveries, verify cryptographic RSA signatures, and test persistent deduplication locks.
          </p>
        </div>

        {/* Safe Simulate Duplicate Action */}
        <button
          onClick={() => handleSimulateDuplicate(selectedEvent?.event_id)}
          disabled={simulatingDup || events.length === 0}
          className="flex items-center space-x-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 text-xs font-bold shadow-fintech active:scale-95 transition-all self-start sm:self-auto disabled:opacity-50"
        >
          {simulatingDup ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Testing Real Idempotency...</span>
            </>
          ) : (
            <>
              <Ban className="h-4 w-4" />
              <span>Simulate Duplicate Event</span>
            </>
          )}
        </button>
      </div>

      {/* Duplicate Test Result Banner */}
      {duplicateTestResult && (
        <div className="rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-navy-900 to-navy-850 p-4 font-mono text-xs space-y-2">
          <div className="flex items-center justify-between text-amber-300 font-bold border-b border-navy-700/60 pb-2">
            <span className="flex items-center space-x-2">
              <Ban className="h-4 w-4 text-amber-400" />
              <span>REAL PERSISTENT DEDUPLICATION TEST RESULT: SUCCESS</span>
            </span>
            <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/30">
              {duplicateTestResult.testedAgainst}
            </span>
          </div>
          <p className="text-slate-200 font-sans text-xs">
            {duplicateTestResult.message}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[11px] text-slate-400 pt-1">
            <span>Event ID: <strong className="text-white">{duplicateTestResult.originalEventId}</strong></span>
            <span>First Processed: <strong>{new Date(duplicateTestResult.firstProcessedAt).toLocaleTimeString()}</strong></span>
            <span>Replay Intercepted: <strong className="text-amber-400">{new Date(duplicateTestResult.replayedAt).toLocaleTimeString()}</strong></span>
            <span>Action Taken: <strong className="text-emerald-400">{duplicateTestResult.actionTaken}</strong></span>
          </div>
        </div>
      )}

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Events Timeline Table */}
        <div className="lg:col-span-2 space-y-3">
          {events.length === 0 ? (
            <div className="rounded-xl border border-navy-700/60 bg-navy-900 p-12 text-center text-slate-400 text-xs font-mono">
              No webhook events recorded yet. Run a sandbox checkout or demo scenario to receive transmissions.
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

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-white">{e.event_type}</span>
                        {isDuplicate && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-mono text-amber-300 border border-amber-500/30">
                            DUPLICATE BLOCKED
                          </span>
                        )}
                        {isFailedSig && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-mono text-rose-300 border border-rose-500/30">
                            SIGNATURE QUARANTINE
                          </span>
                        )}
                        {!isDuplicate && !isFailedSig && (
                          <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-mono text-emerald-300 border border-emerald-500/20">
                            VERIFIED PROCESSED
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-300 font-sans">{e.summary}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400 pt-0.5">
                        <span>ID: {e.event_id}</span>
                        <span>Resource: {e.resource_id}</span>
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

        {/* Right: Event Inspector Panel */}
        <div className="rounded-xl border border-navy-700/60 bg-navy-900 p-5 shadow-fintech h-fit sticky top-20 space-y-4">
          <div className="flex items-center justify-between border-b border-navy-700/60 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Code className="h-4 w-4 text-paypal-accent" />
              <span>Event Transmission Inspector</span>
            </h3>
            {selectedEvent && (
              <span className="text-[10px] font-mono text-slate-400">
                {selectedEvent.is_demo ? 'SYNTHETIC' : 'LIVE SANDBOX'}
              </span>
            )}
          </div>

          {!selectedEvent ? (
            <div className="py-16 text-center text-slate-400 text-xs font-mono">
              Select an event from the timeline to inspect raw cryptographic headers and payload parameters.
            </div>
          ) : (
            <div className="space-y-4 text-xs font-mono">
              <div className="rounded-lg bg-navy-950 p-3 space-y-2 border border-navy-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Verification:</span>
                  <span className={selectedEvent.signature_status === 'FAILED' ? 'text-rose-400' : 'text-emerald-400'}>
                    {selectedEvent.signature_status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Idempotency Status:</span>
                  <span className={selectedEvent.processing_status === 'DUPLICATE_IGNORED' ? 'text-amber-400' : 'text-emerald-400'}>
                    {selectedEvent.processing_status}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Resource Type:</span>
                  <span className="text-slate-200">{selectedEvent.resource_type}</span>
                </div>
              </div>

              {/* Transmission Headers */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-slate-400 font-bold uppercase text-[10px]">Transmission Headers</span>
                  <button
                    onClick={() => copyText(JSON.stringify(selectedEvent.raw_headers, null, 2), 'h')}
                    className="text-[10px] text-paypal-accent hover:text-white flex items-center space-x-1"
                  >
                    {copied === 'h' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied === 'h' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="rounded-lg bg-navy-950 p-3 text-[10px] text-amber-300 overflow-x-auto max-h-40 border border-navy-800">
                  {JSON.stringify(selectedEvent.raw_headers, null, 2)}
                </pre>
              </div>

              {/* Payload Body */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-slate-400 font-bold uppercase text-[10px]">Raw Webhook Body</span>
                  <button
                    onClick={() => copyText(JSON.stringify(selectedEvent.raw_payload, null, 2), 'p')}
                    className="text-[10px] text-paypal-accent hover:text-white flex items-center space-x-1"
                  >
                    {copied === 'p' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copied === 'p' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="rounded-lg bg-navy-950 p-3 text-[10px] text-emerald-300 overflow-x-auto max-h-56 border border-navy-800">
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
