import React, { useState, useEffect } from 'react';
import { DisputeEvidenceCase } from '../types';
import { 
  ShieldCheck, 
  FileText, 
  Truck, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Copy, 
  Check, 
  Layers, 
  ExternalLink 
} from 'lucide-react';
import { api } from '../api';

export const DisputeEvidencePage: React.FC = () => {
  const [disputes, setDisputes] = useState<DisputeEvidenceCase[]>([]);
  const [selectedDispute, setSelectedDispute] = useState<DisputeEvidenceCase | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    loadDisputes();
  }, []);

  const loadDisputes = async () => {
    try {
      const res = await api.getDisputes();
      setDisputes(res.disputes);
      if (res.disputes.length > 0 && !selectedDispute) {
        setSelectedDispute(res.disputes[0]);
      }
    } catch (err) {
      console.error('Failed to load disputes:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleChecklist = async (itemId: string, currentState: boolean) => {
    if (!selectedDispute) return;
    try {
      const res = await api.updateDisputeChecklist(selectedDispute.id, itemId, !currentState);
      setSelectedDispute(res.dispute);
      // Update in list
      setDisputes((prev) => prev.map((d) => (d.id === res.dispute.id ? res.dispute : d)));
    } catch (err: any) {
      alert(`Checklist update failed: ${err.message}`);
    }
  };

  const copyTracking = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopied(num);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-400 font-mono text-xs">Loading Dispute Evidence Workspace...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
          <span>Dispute Evidence Workspace</span>
          <span className="rounded-md bg-paypal-blue/20 px-2 py-0.5 text-xs font-mono font-bold text-paypal-accent border border-paypal-light/30">
            SELLER PROTECTION
          </span>
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Organize documentation, audit delivery confirmation proofs, and assemble evidence packets for PayPal resolution centers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Dispute Cases Selector */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
            Active Dispute Cases ({disputes.length})
          </h3>
          {disputes.map((d) => {
            const isSelected = selectedDispute?.id === d.id;
            return (
              <div
                key={d.id}
                onClick={() => setSelectedDispute(d)}
                className={`p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                  isSelected
                    ? 'border-paypal-light bg-navy-800 shadow-glow-blue'
                    : 'border-navy-700/60 bg-navy-850 hover:border-navy-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-white">{d.dispute_id}</span>
                  <span className="rounded bg-navy-950 px-2 py-0.5 text-[10px] font-mono text-amber-400 border border-navy-700">
                    {d.status}
                  </span>
                </div>
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Order: {d.merchant_order_id}</span>
                  <span className="text-white font-bold">${d.amount.toFixed(2)} {d.currency}</span>
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Reason: {d.reason}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Selected Dispute Evidence Packet */}
        {selectedDispute && (
          <div className="lg:col-span-2 space-y-5">
            {/* Case Overview Banner */}
            <div className="rounded-xl border border-navy-700/80 bg-gradient-to-r from-navy-850 to-navy-900 p-5 shadow-fintech space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-navy-700/60 pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-paypal-accent uppercase">
                    Case Dossier
                  </span>
                  <h3 className="text-base font-bold text-white font-mono">
                    {selectedDispute.dispute_id} &bull; ${selectedDispute.amount.toFixed(2)} {selectedDispute.currency}
                  </h3>
                </div>

                <div className="flex items-center space-x-2 text-xs font-mono">
                  <span className="text-slate-400">Buyer:</span>
                  <span className="text-slate-200">{selectedDispute.buyer_email}</span>
                </div>
              </div>

              {/* AI Evidence Strength Score Meter */}
              <div className="rounded-lg bg-navy-950 p-3.5 border border-navy-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <Sparkles className="h-4 w-4 text-purple-400" />
                    <span className="text-xs font-bold text-white">AI Evidence Strength Score:</span>
                    <span className={`text-xs font-bold font-mono ${
                      selectedDispute.ai_evidence_summary.strength_score >= 80 ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      {selectedDispute.ai_evidence_summary.strength_score} / 100
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-sans mt-1">
                    {selectedDispute.ai_evidence_summary.summary}
                  </p>
                </div>

                <div className="w-full sm:w-32 bg-navy-800 h-2.5 rounded-full overflow-hidden border border-navy-700">
                  <div
                    className="bg-gradient-to-r from-paypal-blue to-emerald-400 h-full transition-all duration-500"
                    style={{ width: `${selectedDispute.ai_evidence_summary.strength_score}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Carrier & Fulfillment Proof Reference */}
            <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-5 shadow-fintech space-y-3">
              <div className="flex items-center space-x-2 border-b border-navy-700/60 pb-2.5">
                <Truck className="h-4 w-4 text-paypal-accent" />
                <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                  Carrier Fulfillment & Delivery Confirmation
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px]">Carrier:</span>
                  <p className="text-white font-bold">{selectedDispute.carrier_name || 'N/A'}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px]">Tracking Number:</span>
                  <p className="text-paypal-accent flex items-center space-x-2">
                    <span>{selectedDispute.tracking_number}</span>
                    <button
                      onClick={() => copyTracking(selectedDispute.tracking_number!)}
                      className="hover:text-white"
                      title="Copy tracking number"
                    >
                      {copied === selectedDispute.tracking_number ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    </button>
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px]">Delivery Timestamp:</span>
                  <p className="text-slate-200">
                    {selectedDispute.delivery_timestamp ? new Date(selectedDispute.delivery_timestamp).toLocaleString() : 'Pending Confirmation'}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-slate-400 text-[10px]">Recipient & Address:</span>
                  <p className="text-slate-300 truncate">
                    {selectedDispute.shipping_address.recipient_name}, {selectedDispute.shipping_address.city}, {selectedDispute.shipping_address.state} {selectedDispute.shipping_address.postal_code}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Required-Document Checklist */}
            <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-5 shadow-fintech space-y-3">
              <div className="flex items-center justify-between border-b border-navy-700/60 pb-2.5">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-emerald-400" />
                  <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                    Seller Protection Document Checklist
                  </h4>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  Click items to toggle submission status
                </span>
              </div>

              <div className="space-y-2">
                {selectedDispute.checklist.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleToggleChecklist(item.id, item.is_provided)}
                    className={`flex items-start space-x-3 rounded-lg border p-3 text-xs transition-colors cursor-pointer ${
                      item.is_provided
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-navy-700/70 bg-navy-950 text-slate-400 hover:border-navy-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={item.is_provided}
                      onChange={() => {}}
                      className="mt-0.5 rounded border-navy-700 text-paypal-blue focus:ring-paypal-accent"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-semibold text-white">{item.item}</span>
                        {item.required_for_seller_protection && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.2 text-[9px] font-mono text-rose-300 border border-rose-500/30">
                            MANDATORY
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{item.notes}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Policy Citations */}
            <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4 space-y-2 text-xs font-mono">
              <h4 className="text-[11px] font-bold uppercase text-slate-400">PayPal Policy Sources</h4>
              {selectedDispute.policy_citations.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 rounded bg-navy-900 border border-navy-800">
                  <div>
                    <span className="text-white font-bold">{p.title}</span> ({p.section})
                    <p className="text-[10px] text-slate-400 font-sans mt-0.5">{p.requirement}</p>
                  </div>
                  <span className="text-emerald-400 text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
