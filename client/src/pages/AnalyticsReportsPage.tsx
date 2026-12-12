import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Download, 
  FileSpreadsheet, 
  FileCode, 
  Calendar, 
  ShieldCheck, 
  AlertTriangle, 
  Ban, 
  DollarSign, 
  Clock, 
  Activity 
} from 'lucide-react';
import { AnalyticsData } from '../types';
import { TrendsChart } from '../components/TrendsChart';
import { api } from '../api';

interface AnalyticsReportsPageProps {
  analytics: AnalyticsData | null;
}

export const AnalyticsReportsPage: React.FC<AnalyticsReportsPageProps> = ({ analytics }) => {
  const [summaryReport, setSummaryReport] = useState<any | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    try {
      const res = await api.getReportSummary();
      setSummaryReport(res.report);
    } catch (err) {
      console.error('Failed to load summary report:', err);
    }
  };

  const handleDownloadCSV = () => {
    window.open('/api/reports/export?format=csv', '_blank');
  };

  const handleDownloadJSON = () => {
    window.open('/api/reports/export?format=json', '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header with Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center space-x-2">
            <span>Analytics & Reliability Reports</span>
            <span className="rounded-md bg-paypal-blue/20 px-2 py-0.5 text-xs font-mono font-bold text-paypal-accent border border-paypal-light/30">
              AUDIT EXPORT
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time financial settlement throughput, duplicate event mitigation, and discrepancy metrics.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            onClick={handleDownloadCSV}
            className="flex items-center space-x-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-200 hover:text-white px-3 py-2 text-xs font-semibold border border-navy-700 transition-all"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleDownloadJSON}
            className="flex items-center space-x-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-slate-200 hover:text-white px-3 py-2 text-xs font-semibold border border-navy-700 transition-all"
          >
            <FileCode className="h-4 w-4 text-paypal-accent" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Main Trends Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TrendsChart data={analytics?.trends || []} />
        </div>

        {/* Executive Summary Report Card */}
        <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center space-x-2 border-b border-navy-700/60 pb-3">
              <BarChart3 className="h-4 w-4 text-paypal-accent" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                Reliability Summary Audit
              </h3>
            </div>

            {summaryReport ? (
              <div className="space-y-3 text-xs font-mono">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Total Orders:</span>
                  <span className="font-bold text-white">{summaryReport.metrics?.total_orders_registered}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Total Settled (USD):</span>
                  <span className="font-bold text-emerald-400">${summaryReport.metrics?.total_settled_volume_usd}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Duplicates Blocked:</span>
                  <span className="font-bold text-amber-400">{summaryReport.metrics?.duplicate_events_intercepted}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Active Discrepancies:</span>
                  <span className="font-bold text-rose-400">{summaryReport.metrics?.active_discrepancies}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Resolved Discrepancies:</span>
                  <span className="font-bold text-emerald-400">{summaryReport.metrics?.resolved_discrepancies}</span>
                </div>

                <div className="pt-2 border-t border-navy-700/60 text-[11px] text-slate-400 font-sans">
                  {summaryReport.audit_notice}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 text-xs font-mono">
                Compiling executive audit metrics...
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-navy-700/50 flex justify-between text-[11px] font-mono text-slate-500">
            <span>Generated: Just now</span>
            <span className="text-paypal-accent">Audited</span>
          </div>
        </div>
      </div>

      {/* Discrepancy Breakdown Category Cards */}
      <div>
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-3">
          Discrepancy Category Breakdown
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4 font-mono text-xs space-y-1">
            <span className="text-[10px] uppercase text-rose-400 font-bold">Financial Risk</span>
            <h4 className="text-sm font-bold text-white">Amount Mismatch</h4>
            <p className="text-2xl font-bold text-rose-400 mt-2">
              {summaryReport?.discrepancy_breakdown?.amount_mismatch || 0}
            </p>
            <p className="text-[10px] text-slate-400 font-sans">Cart total vs settled capture variance</p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4 font-mono text-xs space-y-1">
            <span className="text-[10px] uppercase text-amber-400 font-bold">Fulfillment Risk</span>
            <h4 className="text-sm font-bold text-white">Missing Webhook</h4>
            <p className="text-2xl font-bold text-amber-400 mt-2">
              {summaryReport?.discrepancy_breakdown?.missing_webhook || 0}
            </p>
            <p className="text-[10px] text-slate-400 font-sans">Funds captured on PayPal; order stranded PENDING</p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4 font-mono text-xs space-y-1">
            <span className="text-[10px] uppercase text-orange-400 font-bold">Lifecycle Desync</span>
            <h4 className="text-sm font-bold text-white">Status Desync</h4>
            <p className="text-2xl font-bold text-orange-400 mt-2">
              {summaryReport?.discrepancy_breakdown?.status_desync || 0}
            </p>
            <p className="text-[10px] text-slate-400 font-sans">Internal state conflicts with PayPal status</p>
          </div>

          <div className="rounded-xl border border-navy-700/60 bg-navy-850 p-4 font-mono text-xs space-y-1">
            <span className="text-[10px] uppercase text-purple-400 font-bold">Security Threat</span>
            <h4 className="text-sm font-bold text-white">Signature Spoofed</h4>
            <p className="text-2xl font-bold text-purple-400 mt-2">
              {summaryReport?.discrepancy_breakdown?.signature_spoofed || 0}
            </p>
            <p className="text-[10px] text-slate-400 font-sans">Quarantined forged webhook payloads</p>
          </div>
        </div>
      </div>
    </div>
  );
};
