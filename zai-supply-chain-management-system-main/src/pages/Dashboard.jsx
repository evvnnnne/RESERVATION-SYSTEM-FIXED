import React, { useState, useEffect } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';

const StatCard = ({ title, value, sub, highlight }) => (
  <div className="border border-gray-200 rounded-xl p-5 bg-white">
    <p className="text-sm text-gray-500 mb-2">{title}</p>
    <p className={`text-2xl font-bold ${highlight ? 'text-red-500' : 'text-black'}`}>{value}</p>
    <p className="text-xs text-gray-400 mt-1">{sub}</p>
  </div>
);

const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const Dashboard = () => {
  const [stats, setStats] = useState({
    activeTables: 0, totalTables: 0, todayReservations: 0, todayRevenue: 0, lowStockCount: 0,
  });
  const [recentReservations, setRecentReservations] = useState([]);
  const [weeklyRevenue, setWeeklyRevenue] = useState([]); // real data, not random

  useEffect(() => {
    const fetchDashboard = async () => {
      const today = new Date().toISOString().split('T')[0];

      const { data: tables } = await supabase.from('tables').select('*');
      const active = tables?.filter(t => t.is_active).length || 0;

      const { data: todayRes } = await supabase
        .from('customer_reservations')
        .select()
        .eq('reservation_date', today)
        .neq('status', 'cancelled');

      const { data: todayTx } = await supabase
        .from('sales_transactions')
        .select('total_amount')
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);
      const todayPosRevenue = todayTx?.reduce((s, t) => s + (t.total_amount || 0), 0) || 0;
      const todayReservationRevenue = (todayRes || [])
        .filter(r => r.status !== 'pending')
        .reduce((s, r) => s + (r.total_amount || 0), 0);

      const { data: stock } = await supabase.from('stock_monitoring').select('quantity, reorder_level');
      const lowStock = (stock || []).filter(s => s.quantity < (s.reorder_level ?? 10));

      const { data: recent } = await supabase
        .from('customer_reservations')
        .select('*, profiles(first_name, last_name)')
        .order('created_at', { ascending: false })
        .limit(5);

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      sevenDaysAgo.setHours(0, 0, 0, 0);
      const { data: weekTx } = await supabase
        .from('sales_transactions')
        .select('total_amount, created_at')
        .gte('created_at', sevenDaysAgo.toISOString());

      const byDay = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(sevenDaysAgo);
        d.setDate(d.getDate() + i);
        return { date: d.toISOString().split('T')[0], label: dayLabels[d.getDay() === 0 ? 6 : d.getDay() - 1], revenue: 0 };
      });
      (weekTx || []).forEach(tx => {
        const day = tx.created_at?.split('T')[0];
        const bucket = byDay.find(b => b.date === day);
        if (bucket) bucket.revenue += tx.total_amount || 0;
      });
      setWeeklyRevenue(byDay);

      setStats({
        activeTables: active,
        totalTables: tables?.length || 0,
        todayReservations: todayRes?.length || 0,
        todayRevenue: todayPosRevenue + todayReservationRevenue,
        lowStockCount: lowStock.length,
      });
      setRecentReservations(recent || []);
    };

    fetchDashboard();
  }, []);

  const maxWeekRevenue = Math.max(...weeklyRevenue.map(d => d.revenue), 1);

  return (
    <AdminLayout>
      <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
      <p className="text-gray-500 text-sm mb-6">Overview of Zai's Billiard Hall and Bar Operations</p>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard title="Active Tables" value={`${stats.activeTables}/${stats.totalTables}`} sub="Available for booking" />
        <StatCard title="Today's Reservations" value={stats.todayReservations} sub="Active bookings for today" />
        <StatCard title="Today's Revenue" value={`₱${stats.todayRevenue.toFixed(2)}`} sub="POS sales + reservations" />
        <StatCard title="Low Stock Items" value={stats.lowStockCount} sub="Need to restock soon" highlight={stats.lowStockCount > 0} />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="border border-gray-200 rounded-xl p-5 bg-white">
          <p className="font-semibold mb-1">Weekly Revenue</p>
          <p className="text-xs text-gray-400 mb-4">Real POS revenue for the last 7 days</p>
          <div className="flex items-end gap-2 h-28">
            {weeklyRevenue.map(({ date, label, revenue }) => (
              <div key={date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full rounded-sm" style={{ height: `${Math.max(4, (revenue / maxWeekRevenue) * 100)}%`, backgroundColor: '#5cba67' }} title={`₱${revenue.toFixed(2)}`} />
                <span className="text-xs text-gray-400">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="border border-gray-200 rounded-xl p-5 bg-white">
          <p className="font-semibold mb-1">Low Stock Items</p>
          <p className="text-xs text-gray-400 mb-4">Products below their reorder level</p>
          <div className="flex items-center justify-center h-28">
            <p className={`text-4xl font-black ${stats.lowStockCount > 0 ? 'text-red-500' : 'text-green-600'}`}>{stats.lowStockCount}</p>
          </div>
        </div>
      </div>

      <div className="border border-gray-200 rounded-xl p-5 bg-white">
        <p className="font-semibold mb-1">Recent Reservations</p>
        <p className="text-xs text-gray-400 mb-4">Latest bookings across all tables</p>
        {recentReservations.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No reservations yet.</p>
        ) : (
          <div className="space-y-3">
            {recentReservations.map(res => (
              <div key={res.id} className="flex items-center justify-between border-b border-gray-100 pb-3 last:border-0">
                <div>
                  <p className="text-sm font-medium">{res.profiles?.first_name} {res.profiles?.last_name}</p>
                  <p className="text-xs text-gray-400">{res.reservation_date} — {res.start_time} to {res.end_time}</p>
                </div>
                <span className={`badge badge-sm capitalize ${res.status === 'completed' ? 'badge-success' : res.status === 'pending' ? 'badge-warning' : 'badge-error'}`}>
                  {res.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Dashboard;
