import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';

interface TrendsChartProps {
  data: Array<{
    name: string;
    settled: number;
    discrepancies: number;
    duplicates: number;
  }>;
}

export const TrendsChart: React.FC<TrendsChartProps> = ({ data }) => {
  return (
    <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 p-5 shadow-fintech">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Payment Throughput & Reliability Metrics</h3>
          <p className="text-xs text-slate-400 font-sans">
            Settlement volume ($ USD) vs Intercepted Webhook Duplicates & Discrepancies
          </p>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="settledGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0070BA" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#0070BA" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="dupGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1C2541" vertical={false} />
            <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
            <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0B132B',
                borderColor: '#27345A',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#fff',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
              iconType="circle"
            />
            <Area
              type="monotone"
              dataKey="settled"
              name="Settled Volume ($)"
              stroke="#0070BA"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#settledGrad)"
            />
            <Area
              type="monotone"
              dataKey="duplicates"
              name="Duplicates Blocked"
              stroke="#F59E0B"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#dupGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
