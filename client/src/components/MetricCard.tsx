import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  badge?: string;
  badgeVariant?: 'success' | 'warning' | 'danger' | 'info' | 'purple';
  glowColor?: 'blue' | 'purple' | 'green' | 'amber';
  tooltip?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeVariant = 'info',
  glowColor = 'blue',
  tooltip,
}) => {
  const badgeStyles = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    danger: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
  };

  const glowStyles = {
    blue: 'group-hover:border-paypal-light/40 group-hover:shadow-glow-blue',
    purple: 'group-hover:border-purple-500/40 group-hover:shadow-glow-purple',
    green: 'group-hover:border-emerald-500/40 group-hover:shadow-glow-green',
    amber: 'group-hover:border-amber-500/40',
  };

  return (
    <div
      title={tooltip}
      className={`group relative rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech transition-all duration-300 ${glowStyles[glowColor]}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400 font-mono">
          {title}
        </span>
        <div className="rounded-lg bg-navy-800/80 p-2 text-slate-300 border border-navy-700/60 group-hover:text-paypal-accent transition-colors">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <div className="text-2xl font-bold tracking-tight text-white font-mono">
          {value}
        </div>
        {badge && (
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${badgeStyles[badgeVariant]}`}
          >
            {badge}
          </span>
        )}
      </div>

      {subtitle && (
        <p className="mt-2 text-xs text-slate-400 font-sans flex items-center">
          {subtitle}
        </p>
      )}
    </div>
  );
};
