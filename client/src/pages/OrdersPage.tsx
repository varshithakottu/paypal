import React, { useState } from 'react';
import { Order } from '../types';
import { 
  Receipt, 
  Search, 
  Filter, 
  CreditCard, 
  Eye, 
  CheckCircle2, 
  Clock, 
  RefreshCw,
  ArrowRight,
  ArrowUpDown,
  Download,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { api } from '../api';

interface OrdersPageProps {
  orders: Order[];
  onSelectOrder: (order: Order) => void;
  onRefresh: () => void;
  onOpenCheckout: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  orders,
  onSelectOrder,
  onRefresh,
  onOpenCheckout,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CAPTURED' | 'PENDING' | 'FAILED'>('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const itemsPerPage = 8;
  const [capturingId, setCapturingId] = useState<string | null>(null);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.merchant_order_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (order.paypal_order_id && order.paypal_order_id.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (sortBy === 'date') {
      const diff = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return sortOrder === 'desc' ? diff : -diff;
    } else {
      const diff = b.amount - a.amount;
      return sortOrder === 'desc' ? diff : -diff;
    }
  });

  const totalPages = Math.ceil(sortedOrders.length / itemsPerPage) || 1;
  const paginatedOrders = sortedOrders.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const toggleSort = (type: 'date' | 'amount') => {
    if (sortBy === type) {
      setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(type);
      setSortOrder('desc');
    }
  };

  const handleCapture = async (orderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCapturingId(orderId);
    try {
      await api.captureOrder(orderId);
      onRefresh();
    } catch (err: any) {
      alert(`Capture failed: ${err.message}`);
    } finally {
      setCapturingId(null);
    }
  };

  const handleExportCSV = () => {
    window.open('/api/reports/export?format=csv', '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Transaction Explorer & Ledgers
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Internal merchant transactions synchronized with PayPal REST v2 API states.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            onClick={handleExportCSV}
            className="flex items-center space-x-1.5 rounded-lg bg-navy-850 hover:bg-navy-800 text-slate-300 hover:text-white px-3 py-2 text-xs font-semibold border border-navy-700 transition-all"
          >
            <Download className="h-4 w-4 text-paypal-accent" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={onOpenCheckout}
            className="flex items-center space-x-2 rounded-lg bg-gradient-to-r from-paypal-blue to-paypal-light px-3.5 py-2 text-xs font-semibold text-white shadow-glow-blue hover:brightness-110 active:scale-95 transition-all"
          >
            <CreditCard className="h-4 w-4" />
            <span>New Sandbox Checkout</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-3 rounded-xl border border-navy-700/60 bg-navy-850 p-3">
        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by order ID, email, PayPal ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-navy-700 bg-navy-950 py-1.5 pl-9 pr-3 text-xs font-mono text-white placeholder-slate-500 focus:border-paypal-light focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          {/* Status filters */}
          <div className="flex items-center space-x-1 bg-navy-950 p-1 rounded-lg border border-navy-700">
            {(['ALL', 'CAPTURED', 'PENDING', 'FAILED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1 text-[11px] font-semibold rounded-md transition-all ${
                  statusFilter === st
                    ? 'bg-paypal-blue text-white shadow-glow-blue'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Sort toggles */}
          <div className="flex items-center space-x-1 bg-navy-950 p-1 rounded-lg border border-navy-700 text-xs font-mono">
            <button
              onClick={() => toggleSort('date')}
              className={`px-2.5 py-1 rounded-md flex items-center space-x-1 ${sortBy === 'date' ? 'bg-navy-800 text-white' : 'text-slate-400'}`}
            >
              <span>Date</span>
              <ArrowUpDown className="h-3 w-3" />
            </button>
            <button
              onClick={() => toggleSort('amount')}
              className={`px-2.5 py-1 rounded-md flex items-center space-x-1 ${sortBy === 'amount' ? 'bg-navy-800 text-white' : 'text-slate-400'}`}
            >
              <span>Amount</span>
              <ArrowUpDown className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-navy-700/60 bg-gradient-to-b from-navy-850 to-navy-900/90 shadow-fintech overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/70 border-b border-navy-700/60 font-mono text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-3 px-4">Merchant Order ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">PayPal ID</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/40 font-mono">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const isCapturing = capturingId === order.id;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order)}
                      className="hover:bg-navy-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-bold text-white">
                        {order.merchant_order_id}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 font-sans">
                        {order.customer_email}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-100">
                        ${order.amount.toFixed(2)} <span className="text-[10px] text-slate-400">{order.currency}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center space-x-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                            order.status === 'CAPTURED'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : order.status === 'PENDING'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {order.status === 'CAPTURED' && <CheckCircle2 className="h-3 w-3" />}
                          {order.status === 'PENDING' && <Clock className="h-3 w-3" />}
                          <span>{order.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-paypal-accent text-[11px]">
                        {order.paypal_order_id ? (
                          <span>{order.paypal_order_id}</span>
                        ) : (
                          <span className="text-slate-500">None</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {new Date(order.created_at).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {order.status === 'PENDING' && order.paypal_order_id && (
                            <button
                              onClick={(e) => handleCapture(order.id, e)}
                              disabled={isCapturing}
                              className="rounded bg-paypal-blue hover:bg-paypal-light px-2.5 py-1 text-[11px] font-bold text-white shadow-glow-blue disabled:opacity-50"
                            >
                              {isCapturing ? 'Capturing...' : 'Capture'}
                            </button>
                          )}
                          <button
                            onClick={() => onSelectOrder(order)}
                            className="rounded p-1 text-slate-400 hover:text-white hover:bg-navy-700"
                            title="Inspect Details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between px-4 py-3 bg-navy-950/50 border-t border-navy-700/60 font-mono text-xs">
          <span className="text-slate-400">
            Showing {paginatedOrders.length} of {sortedOrders.length} records &bull; Page {page} of {totalPages}
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1 rounded bg-navy-800 text-slate-300 hover:text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1 rounded bg-navy-800 text-slate-300 hover:text-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
