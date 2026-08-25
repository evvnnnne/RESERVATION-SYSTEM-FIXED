import React, { useState, useEffect } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';

const parseItems = (items) => {
  if (!items) return [];
  if (typeof items === 'string') { try { return JSON.parse(items); } catch { return []; } }
  return Array.isArray(items) ? items : [];
};

const Analytics = () => {
  const [salesData, setSalesData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [reservationStats, setReservationStats] = useState({ total: 0, completed: 0, cancelled: 0, pending: 0 });
  const [period, setPeriod] = useState('week');

  useEffect(() => { fetchAnalytics(); }, [period]);

  const fetchAnalytics = async () => {
    const now = new Date();
    let from;
    if (period === 'week') from = new Date(now - 7 * 86400000);
    else if (period === 'month') from = new Date(now - 30 * 86400000);
    else from = new Date(now.getFullYear(), 0, 1);
    const fromStr = from.toISOString().split('T')[0];

    const { data: txData } = await supabase
      .from('sales_transactions')
      .select('total_amount, items, created_at')
      .gte('created_at', `${fromStr}T00:00:00`);

    const dailyMap = {};
    (txData || []).forEach(tx => {
      const day = tx.created_at?.split('T')[0];
      dailyMap[day] = (dailyMap[day] || 0) + (tx.total_amount || 0);
    });
    setSalesData(Object.entries(dailyMap).map(([date, revenue]) => ({ date, revenue })).slice(-7));

    const productMap = {};
    (txData || []).forEach(tx => {
      parseItems(tx.items).forEach(item => {
        const key = item.variant_name ? `${item.product_name} (${item.variant_name})` : item.product_name;
        if (!productMap[key]) productMap[key] = { qty: 0, revenue: 0 };
        productMap[key].qty += item.qty;
        productMap[key].revenue += item.price * item.qty;
      });
    });
    setTopProducts(
      Object.entries(productMap).map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue).slice(0, 5)
    );

    const { data: resData } = await supabase
      .from('customer_reservations')
      .select('status')
      .gte('created_at', `${fromStr}T00:00:00`);

    const stats = { total: 0, completed: 0, cancelled: 0, pending: 0 };
    (resData || []).forEach(r => { stats.total++; stats[r.status] = (stats[r.status] || 0) + 1; });
    setReservationStats(stats);
  };

  const maxRevenue = Math.max(...salesData.map(d => d.revenue), 1);

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Analytics & Reports</h1>
          <p className="text-gray-500 text-sm">Business insights and performance metrics</p>
        </div>
        <div className="flex gap-2">
          {['week', 'month', 'year'].map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`btn btn-sm rounded-full capitalize ${period === p ? 'text-white' : 'btn-ghost border border-gray-300'}`}
              style={period === p ? { backgroundColor: '#204226' } : {}}>
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Reservations', value: reservationStats.total, color: 'text-black' },
          { label: 'Completed', value: reservationStats.completed, color: 'text-green-600' },
          { label: 'Pending', value: reservationStats.pending, color: 'text-yellow-600' },
          { label: 'Cancelled', value: reservationStats.cancelled, color: 'text-red-500' },
        ].map(({ label, value, color }) => (
          <div key={label} className="border border-gray-200 rounded-xl p-5 bg-white">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-gray-200 rounded-xl p-5 bg-white">
          <p className="font-semibold mb-1">Daily Revenue</p>
          <p className="text-xs text-gray-400 mb-4">Sales trend for selected period</p>
          {salesData.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No sales data yet.</p>
          ) : (
            <div className="flex items-end gap-1 h-32">
              {salesData.map(({ date, revenue }) => (
                <div key={date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full rounded-sm" style={{ height: `${(revenue / maxRevenue) * 100}%`, backgroundColor: '#5cba67' }} title={`₱${revenue.toFixed(0)}`} />
                  <span className="text-xs text-gray-400 text-[9px]">{date?.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-gray-200 rounded-xl p-5 bg-white">
          <p className="font-semibold mb-1">Top Selling Products</p>
          <p className="text-xs text-gray-400 mb-4">By revenue for selected period</p>
          {topProducts.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No sales data yet.</p>
          ) : (
            <div className="space-y-3">
              {topProducts.map((product, i) => {
                const pct = Math.round((product.revenue / topProducts[0].revenue) * 100);
                return (
                  <div key={product.name}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{i + 1}. {product.name}</span>
                      <span className="text-gray-500">₱{product.revenue.toFixed(0)} ({product.qty} sold)</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                      <div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: '#204226' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default Analytics;
