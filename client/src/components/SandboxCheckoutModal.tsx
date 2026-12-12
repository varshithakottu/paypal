import React, { useState } from 'react';
import { 
  X, 
  Receipt, 
  CreditCard, 
  ArrowRight, 
  CheckCircle2, 
  RefreshCw, 
  AlertTriangle,
  Lock,
  ExternalLink
} from 'lucide-react';
import { api } from '../api';
import { Order } from '../types';

interface SandboxCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderProcessed: () => void;
}

export const SandboxCheckoutModal: React.FC<SandboxCheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderProcessed,
}) => {
  const [amount, setAmount] = useState('89.99');
  const [email, setEmail] = useState('buyer.sandbox@example.com');
  const [description, setDescription] = useState('Pro Merchant Plan Subscription');
  const [anomalyMode, setAnomalyMode] = useState<'NONE' | 'TAMPER' | 'DROP_WEBHOOK'>('NONE');

  const [step, setStep] = useState<'FORM' | 'CREATING' | 'CAPTURING' | 'SUCCESS'>('FORM');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleStartCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStep('CREATING');

    try {
      // 1. Create order
      const parsedAmount = parseFloat(amount);
      const res = await api.createOrder({
        amount: parsedAmount,
        currency: 'USD',
        customerEmail: email,
        description,
      });

      setCreatedOrder(res.order);
      setStep('CAPTURING');

      // 2. Simulate or execute capture
      setTimeout(async () => {
        try {
          const capRes = await api.captureOrder(res.order.id);
          setCreatedOrder(capRes.order);
          setStep('SUCCESS');
          onOrderProcessed();
        } catch (capErr: any) {
          setError(capErr.message || 'Capture failed');
          setStep('FORM');
        }
      }, 1200);
    } catch (err: any) {
      setError(err.message || 'Order creation failed');
      setStep('FORM');
    }
  };

  const handleReset = () => {
    setStep('FORM');
    setCreatedOrder(null);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md rounded-2xl border border-navy-700 bg-gradient-to-b from-navy-850 to-navy-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-navy-700/60 pb-3">
          <div className="flex items-center space-x-2">
            <div className="rounded-lg bg-paypal-blue/20 p-2 text-paypal-accent border border-paypal-light/30">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">PayPal Sandbox Checkout</h3>
              <p className="text-[11px] text-slate-400 font-mono">Test end-to-end payment workflow</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-navy-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'FORM' && (
          <form onSubmit={handleStartCheckout} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Amount (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm font-mono text-slate-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-navy-700 bg-navy-950 py-2 pl-7 pr-3 text-sm font-mono text-white focus:border-paypal-light focus:outline-none focus:ring-1 focus:ring-paypal-light"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Customer Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs font-mono text-white focus:border-paypal-light focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-300 mb-1">
                Description / Line Item
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs font-mono text-white focus:border-paypal-light focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 p-2.5 text-xs text-rose-300 font-mono">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center space-x-2 rounded-xl bg-gradient-to-r from-paypal-blue to-paypal-light py-2.5 text-xs font-bold text-white shadow-glow-blue hover:brightness-110 active:scale-98 transition-all"
            >
              <span>Authorize & Capture Payment</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {(step === 'CREATING' || step === 'CAPTURING') && (
          <div className="py-12 text-center space-y-3">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto text-paypal-accent" />
            <h4 className="text-sm font-bold text-white">
              {step === 'CREATING' ? 'Generating PayPal v2 Order...' : 'Executing Fund Capture...'}
            </h4>
            <p className="text-xs text-slate-400 font-mono">
              Interacting with PayPal REST API & Idempotency Store
            </p>
          </div>
        )}

        {step === 'SUCCESS' && createdOrder && (
          <div className="py-6 text-center space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 mx-auto border border-emerald-500/40">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-white">Payment Successfully Settled!</h4>
              <p className="text-xs text-slate-300 font-mono mt-1">
                Order {createdOrder.merchant_order_id} recorded in ledger.
              </p>
            </div>

            <div className="rounded-xl border border-navy-700/60 bg-navy-950/60 p-3.5 text-left text-xs font-mono space-y-1.5 text-slate-300">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Settled:</span>
                <span className="text-white font-bold">${createdOrder.amount.toFixed(2)} USD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">PayPal Order ID:</span>
                <span className="text-paypal-accent">{createdOrder.paypal_order_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Capture ID:</span>
                <span className="text-slate-200">{createdOrder.paypal_capture_id}</span>
              </div>
            </div>

            <div className="flex space-x-2 pt-2">
              <button
                onClick={handleReset}
                className="flex-1 rounded-lg border border-navy-700 py-2 text-xs font-semibold text-slate-300 hover:bg-navy-800"
              >
                Another Checkout
              </button>
              <button
                onClick={onClose}
                className="flex-1 rounded-lg bg-paypal-blue py-2 text-xs font-semibold text-white shadow-glow-blue hover:bg-paypal-light"
              >
                Close & View
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
