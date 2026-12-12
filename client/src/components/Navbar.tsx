import React from 'react';
import { 
  ShieldCheck, 
  Activity, 
  Receipt, 
  AlertTriangle, 
  Webhook, 
  Sparkles, 
  Sliders, 
  PlayCircle,
  Database,
  ExternalLink,
  Home,
  FileCheck2,
  BarChart3
} from 'lucide-react';
import { ConfigStatus } from '../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  config: ConfigStatus | null;
  onOpenCheckout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  config,
  onOpenCheckout,
}) => {
  const navItems = [
    { id: 'landing', label: 'Home', icon: Home },
    { id: 'dashboard', label: 'Overview', icon: Activity },
    { id: 'orders', label: 'Transactions', icon: Receipt },
    { id: 'events', label: 'Event Monitor', icon: Webhook },
    { id: 'reconciliations', label: 'Reconciliation', icon: AlertTriangle },
    { id: 'ai', label: 'AI Copilot', icon: Sparkles },
    { id: 'disputes', label: 'Disputes', icon: FileCheck2 },
    { id: 'analytics', label: 'Reports', icon: BarChart3 },
    { id: 'scenarios', label: 'Demo Runner', icon: PlayCircle, highlight: true },
    { id: 'settings', label: 'Settings', icon: Sliders },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-navy-800/80 bg-navy-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-paypal-blue via-paypal-light to-paypal-accent shadow-glow-blue">
            <ShieldCheck className="h-6 w-6 text-white" />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-lg tracking-tight text-white">FlowGuard</span>
              <span className="rounded-md bg-paypal-light/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paypal-accent border border-paypal-light/30">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono tracking-tight hidden sm:block">
              Payment Reliability & Idempotency Copilot
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden md:flex items-center space-x-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center space-x-2 rounded-lg px-3 py-2 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-paypal-blue/20 text-white border border-paypal-light/40 shadow-glow-blue'
                    : item.highlight
                    ? 'text-paypal-accent hover:bg-navy-800/60 border border-paypal-accent/30'
                    : 'text-slate-300 hover:bg-navy-800/50 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-paypal-accent' : item.highlight ? 'text-paypal-accent' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {item.highlight && (
                  <span className="flex h-1.5 w-1.5 rounded-full bg-paypal-accent animate-pulse" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Status Indicators & Action */}
        <div className="flex items-center space-x-3">
          {/* Status Badges */}
          <div className="hidden lg:flex items-center space-x-2 text-[11px]">
            <div className="flex items-center space-x-1.5 rounded-full bg-navy-800/80 px-2.5 py-1 border border-navy-700 font-mono text-slate-300">
              <span className={`h-2 w-2 rounded-full ${config?.paypal.isConfigured ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              <span>PayPal {config?.paypal.mode ? config.paypal.mode.toUpperCase() : 'SANDBOX'}</span>
            </div>

            <div className="flex items-center space-x-1.5 rounded-full bg-navy-800/80 px-2.5 py-1 border border-navy-700 font-mono text-slate-300">
              <Sparkles className="h-3 w-3 text-purple-400" />
              <span>{config?.ai.isConfigured ? 'Gemini 2.5' : 'Forensics Engine'}</span>
            </div>
          </div>

          {/* Quick Sandbox Checkout Button */}
          <button
            onClick={onOpenCheckout}
            className="flex items-center space-x-2 rounded-lg bg-gradient-to-r from-paypal-blue to-paypal-light px-3.5 py-2 text-xs font-semibold text-white shadow-glow-blue hover:brightness-110 active:scale-95 transition-all"
          >
            <Receipt className="h-4 w-4" />
            <span className="hidden sm:inline">Sandbox Checkout</span>
            <span className="sm:hidden">Pay</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="flex md:hidden overflow-x-auto border-t border-navy-800/60 px-4 py-2 space-x-1 scrollbar-none">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex whitespace-nowrap items-center space-x-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                isActive ? 'bg-paypal-blue/30 text-white border border-paypal-light/30' : 'text-slate-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
