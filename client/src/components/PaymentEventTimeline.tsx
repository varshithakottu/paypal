import React, { useState } from 'react';
import { PayPalWebhookEvent } from '../types';
import { 
  CheckCircle, 
  Copy, 
  ShieldCheck, 
  ShieldAlert, 
  Filter, 
  Clock, 
  Eye, 
  Check, 
  Layers, 
  Ban,
  ArrowRight
} from 'lucide-react';

interface PaymentEventTimelineProps {
  events: PayPalWebhookEvent[];
  onSelectEvent?: (event: PayPalWebhookEvent) => void;
}

export const PaymentEventTimeline: React.FC<PaymentEventTimelineProps> = ({
  events,
  onSelectEvent,
}) => {
  const [filter, setFilter] = useState<'ALL' | 'VERIFIED' | 'DUPLICATES' | 'SECURITY'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredEvents = events.filter((e) => {
    if (filter === 'VERIFIED') return e.processing_status === 'PROCESSED' && e.signature_status !== 'FAILED';
    if (filter === 'DUPLICATES') return e.processing_status === 'DUPLICATE_IGNORED';
    if (filter === 'SECURITY') return e.signature_status === 'FAILED';
    return true;
  });

  const handleCopy = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-navy-700/60">
        <div>
          <h3 className="text-base font-semibold text-white flex items-center space-x-2">
            <Layers className="h-4 w-4 text-paypal-accent" />
            <span>Live Webhook & Idempotency Timeline</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time audit log of PayPal transmissions, cryptographic checks, and duplicate deduplications.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 self-start sm:self-auto bg-navy-950 p-1 rounded-lg border border-navy-700">
          <button
            onClick={() => setFilter('ALL')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
              filter === 'ALL' ? 'bg-paypal-blue text-white shadow-glow-blue' : 'text-slate-400 hover:text-white'
            }`}
          >
            All ({events.length})
          </button>
          <button
            onClick={() => setFilter('VERIFIED')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
              filter === 'VERIFIED' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Processed
          </button>
          <button
            onClick={() => setFilter('DUPLICATES')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
              filter === 'DUPLICATES' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Duplicates Blocked
          </button>
          <button
            onClick={() => setFilter('SECURITY')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all ${
              filter === 'SECURITY' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Quarantined
          </button>
        </div>
      </div>

      {/* Events List */}
      <div className="mt-4 divide-y divide-navy-700/40">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs font-mono">
            No webhook events recorded under the active filter.
          </div>
        ) : (
          filteredEvents.map((event) => {
            const isDuplicate = event.processing_status === 'DUPLICATE_IGNORED';
            const isFailedSig = event.signature_status === 'FAILED';

            return (
              <div
                key={event.id}
                onClick={() => onSelectEvent && onSelectEvent(event)}
                className="group relative flex items-start space-x-3 py-3.5 px-2 hover:bg-navy-800/40 rounded-lg transition-colors cursor-pointer"
              >
                {/* Status Icon */}
                <div className="mt-1 flex-shrink-0">
                  {isFailedSig ? (
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/30">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                  ) : isDuplicate ? (
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      <Ban className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                  )}
                </div>

                {/* Event Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-white">
                      {event.event_type}
                    </span>

                    {/* Idempotency / Sig Badge */}
                    {isDuplicate && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-400 border border-amber-500/30">
                        DUPLICATE INTERCEPTED
                      </span>
                    )}
                    {isFailedSig && (
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/40">
                        SIGNATURE REJECTED
                      </span>
                    )}
                    {!isDuplicate && !isFailedSig && (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
                        {event.signature_status === 'SIMULATED_DEMO' ? 'DEMO VERIFIED' : 'LIVE VERIFIED'}
                      </span>
                    )}

                    {event.is_demo && (
                      <span className="rounded bg-navy-800 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 border border-navy-700">
                        SIMULATED
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-300 font-sans truncate">
                    {event.summary}
                  </p>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 font-mono">
                    <span className="flex items-center space-x-1">
                      <span>ID:</span>
                      <span className="text-slate-300">{event.event_id}</span>
                      <button
                        onClick={(e) => handleCopy(event.event_id, e)}
                        className="hover:text-white"
                        title="Copy Event ID"
                      >
                        {copiedId === event.event_id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </span>

                    <span className="flex items-center space-x-1">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(event.created_at).toLocaleTimeString()}</span>
                    </span>

                    {event.resource_id && (
                      <span className="hidden sm:inline">
                        Resource: <span className="text-slate-300">{event.resource_id}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Inspect Action */}
                <div className="self-center hidden sm:block">
                  <div className="flex items-center space-x-1 text-xs text-paypal-accent opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>Inspect</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
