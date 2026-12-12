import React from 'react';
import { DiscrepancyType, SeverityLevel } from '../types';
import { CheckCircle2, AlertTriangle, AlertOctagon, HelpCircle, ShieldAlert } from 'lucide-react';

interface ReconciliationBadgeProps {
  type?: DiscrepancyType;
  severity?: SeverityLevel;
  size?: 'sm' | 'md';
}

export const ReconciliationBadge: React.FC<ReconciliationBadgeProps> = ({
  type,
  severity,
  size = 'md',
}) => {
  const isSm = size === 'sm';
  const sizeClasses = isSm ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  if (severity) {
    switch (severity) {
      case 'RESOLVED':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-full font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 ${sizeClasses}`}>
            <CheckCircle2 className={isSm ? "h-3 w-3" : "h-3.5 w-3.5"} />
            <span>Resolved / In Sync</span>
          </span>
        );
      case 'LOW':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-full font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30 ${sizeClasses}`}>
            <HelpCircle className={isSm ? "h-3 w-3" : "h-3.5 w-3.5"} />
            <span>Low Severity</span>
          </span>
        );
      case 'MEDIUM':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-full font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 ${sizeClasses}`}>
            <AlertTriangle className={isSm ? "h-3 w-3" : "h-3.5 w-3.5"} />
            <span>Medium Severity</span>
          </span>
        );
      case 'HIGH':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-full font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/30 ${sizeClasses}`}>
            <AlertTriangle className={isSm ? "h-3 w-3" : "h-3.5 w-3.5"} />
            <span>High Severity</span>
          </span>
        );
      case 'CRITICAL':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-full font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/40 animate-pulse ${sizeClasses}`}>
            <AlertOctagon className={isSm ? "h-3 w-3" : "h-3.5 w-3.5"} />
            <span>Critical Discrepancy</span>
          </span>
        );
    }
  }

  if (type) {
    switch (type) {
      case 'NONE':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ${sizeClasses}`}>
            <span>VERIFIED_SYNC</span>
          </span>
        );
      case 'AMOUNT_MISMATCH':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-rose-500/15 text-rose-400 border border-rose-500/30 ${sizeClasses}`}>
            <span>AMOUNT_MISMATCH</span>
          </span>
        );
      case 'STATUS_DESYNC':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-orange-500/15 text-orange-400 border border-orange-500/30 ${sizeClasses}`}>
            <span>STATUS_DESYNC</span>
          </span>
        );
      case 'MISSING_WEBHOOK':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-amber-500/15 text-amber-400 border border-amber-500/30 ${sizeClasses}`}>
            <span>MISSING_WEBHOOK</span>
          </span>
        );
      case 'SIGNATURE_SPOOFED':
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-red-600/20 text-red-300 border border-red-500/40 ${sizeClasses}`}>
            <ShieldAlert className="h-3 w-3 mr-1" />
            <span>SIGNATURE_SPOOFED</span>
          </span>
        );
      default:
        return (
          <span className={`inline-flex items-center space-x-1 rounded-md font-mono bg-slate-700 text-slate-300 ${sizeClasses}`}>
            <span>{type}</span>
          </span>
        );
    }
  }

  return null;
};
