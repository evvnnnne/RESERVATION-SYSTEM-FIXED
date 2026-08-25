import React, { useState, useEffect } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';
import { MdAttachMoney, MdReceipt, MdFilterList, MdClose, MdDownload } from 'react-icons/md';
import { FaMoneyBillWave, FaMobileAlt } from 'react-icons/fa';

// items is a jsonb column and Supabase already returns it parsed as an
// array — never call JSON.parse() on it directly, that throws.
const parseItems = (items) => {
  if (!items) return [];
  if (typeof items === 'string') {
    try { return JSON.parse(items); } catch { return []; }
  }
  return Array.isArray(items) ? items : [];
};

const Sales = () => {
  const [transactions, setTransactions] = useState([]);
  const [filterDate, setFilterDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({ total: 0, count: 0, cash: 0, gcash: 0 });
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => { fetchTransactions(); }, [filterDate]);

  const fetchTransactions = async () => {
    setLoading(true);
    let query = supabase
      .from('sales_transactions')
      .select('*, staff:profiles!staff_id(first_name, last_name, email)')
      .order('created_at', { ascending: false });

    if (filterDate) {
      query = query.gte('created_at', `${filterDate}T00:00:00`).lte('created_at', `${filterDate}T23:59:59`);
    }

    const { data, error } = await query;
    if (error) console.error('SALES FETCH ERROR:', error);
    if (data) {
      setTransactions(data);
      const total = data.reduce((s, t) => s + (t.total_amount || 0), 0);
      const cash = data.filter(t => t.payment_method === 'Cash').reduce((s, t) => s + (t.total_amount || 0), 0);
      const gcash = data.filter(t => t.payment_method === 'GCash').reduce((s, t) => s + (t.total_amount || 0), 0);
      setSummary({ total, count: data.length, cash, gcash });
    }
    setLoading(false);
  };

  const exportCSV = () => {
    const headers = ['ID', 'Staff', 'Items', 'Payment Method', 'Total Amount', 'Date & Time'];
    const rows = transactions.map(tx => {
      const items = parseItems(tx.items);
      return [
        tx.id?.slice(0, 8).toUpperCase(),
        `${tx.staff?.first_name || ''} ${tx.staff?.last_name || ''}`.trim() || '—',
        items.map(i => `${i.product_name}${i.variant_name ? ` (${i.variant_name})` : ''} x${i.qty}`).join(' | '),
        tx.payment_method,
        tx.total_amount?.toFixed(2),
        new Date(tx.created_at).toLocaleString(),
      ];
    });
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_${filterDate || 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-gray-500 text-sm">Transaction history and daily sales</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 bg-white">
            <MdFilterList className="text-gray-400" />
            <input type="date" className="text-sm bg-transparent outline-none text-gray-700" value={filterDate} onChange={e => setFilterDate(e.target.value)} />
            {filterDate && <button onClick={() => setFilterDate('')} className="text-gray-400 hover:text-gray-600"><MdClose className="text-sm" /></button>}
          </div>
          <button onClick={exportCSV} disabled={transactions.length === 0} className="btn btn-ghost btn-sm rounded-full gap-2 border border-gray-200">
            <MdDownload /> Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="relative rounded-2xl p-5 overflow-hidden shadow-sm col-span-2 lg:col-span-1" style={{ background: 'linear-gradient(135deg, #142b19, #204226)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-white/70 uppercase tracking-wider">Total Revenue</p>
            <MdAttachMoney className="text-white text-lg" />
          </div>
          <p className="text-2xl font-black text-white">₱{summary.total.toFixed(2)}</p>
          <p className="text-xs text-white/60 mt-1">{filterDate ? `For ${filterDate}` : 'All time'}</p>
        </div>
        <div className="relative rounded-2xl p-5 overflow-hidden shadow-sm" style={{ background: 'linear-gradient(135deg, #1e3a5f, #2563eb)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-white/70 uppercase tracking-wider">Transactions</p>
            <MdReceipt className="text-white text-lg" />
          </div>
          <p className="text-2xl font-black text-white">{summary.count}</p>
        </div>
        <div className="relative rounded-2xl p-5 overflow-hidden shadow-sm" style={{ background: 'linear-gradient(135deg, #374151, #1f2937)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-white/70 uppercase tracking-wider">Cash</p>
            <FaMoneyBillWave className="text-white text-base" />
          </div>
          <p className="text-2xl font-black text-white">₱{summary.cash.toFixed(2)}</p>
        </div>
        <div className="relative rounded-2xl p-5 overflow-hidden shadow-sm" style={{ background: 'linear-gradient(135deg, #1e40af, #3b82f6)' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-bold text-white/70 uppercase tracking-wider">GCash</p>
            <FaMobileAlt className="text-white text-base" />
          </div>
          <p className="text-2xl font-black text-white">₱{summary.gcash.toFixed(2)}</p>
        </div>
      </div>

      <div className="border border-gray-200 rounded-2xl bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="table w-full">
            <thead>
              <tr className="text-xs text-gray-500">
                <th>ID</th><th>Staff</th><th>Items</th><th>Payment</th><th>Amount</th><th>Date & Time</th><th></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12"><span className="loading loading-spinner loading-md text-gray-300" /></td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400 text-sm">No transactions found.</td></tr>
              ) : transactions.map(tx => {
                const items = parseItems(tx.items);
                return (
                  <tr key={tx.id} className="border-b border-gray-50 hover:bg-gray-50 text-sm">
                    <td><span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded-lg text-gray-600">{tx.id?.slice(0, 8).toUpperCase()}</span></td>
                    <td>
                      <p className="font-semibold text-sm text-gray-800">{tx.staff?.first_name} {tx.staff?.last_name}</p>
                      <p className="text-xs text-gray-400">{tx.staff?.email}</p>
                    </td>
                    <td>
                      <p className="text-xs text-gray-500 max-w-xs truncate">
                        {items.map(i => `${i.product_name} x${i.qty}`).join(', ') || '—'}
                      </p>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${tx.payment_method === 'Cash' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                        {tx.payment_method}
                      </span>
                    </td>
                    <td><span className="font-black text-gray-800">₱{tx.total_amount?.toFixed(2)}</span></td>
                    <td>
                      <p className="text-xs text-gray-500">{new Date(tx.created_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</p>
                      <p className="text-xs text-gray-400">{new Date(tx.created_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })}</p>
                    </td>
                    <td><button onClick={() => setSelectedTx(tx)} className="btn btn-xs btn-ghost rounded-full text-gray-400 hover:text-black">View</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTx && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="font-black text-lg">Transaction Receipt</h2>
                <p className="text-xs text-gray-400 font-mono">{selectedTx.id?.slice(0, 12).toUpperCase()}</p>
              </div>
              <button onClick={() => setSelectedTx(null)} className="btn btn-ghost btn-sm btn-circle"><MdClose /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Staff</span>
                <span className="font-semibold">{selectedTx.staff?.first_name} {selectedTx.staff?.last_name}</span>
              </div>
              <div className="border-t border-gray-100 pt-3">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Items</p>
                {parseItems(selectedTx.items).map((item, i) => (
                  <div key={i} className="flex justify-between text-sm mb-1">
                    <span>{item.product_name}{item.variant_name ? ` (${item.variant_name})` : ''} ×{item.qty}</span>
                    <span className="font-semibold">₱{(item.price * item.qty).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between font-black text-lg">
                <span>Total</span><span>₱{selectedTx.total_amount?.toFixed(2)}</span>
              </div>
            </div>
            <div className="px-6 pb-5">
              <button onClick={() => setSelectedTx(null)} className="btn w-full rounded-full text-white" style={{ backgroundColor: '#204226' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default Sales;
