import React, { useState, useEffect, useContext } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';

const statusBadge = (status) => ({
  pending: 'badge-warning', completed: 'badge-success', cancelled: 'badge-error',
}[status] || 'badge-ghost');

// Note: this schema's reservation flow only uses pending / completed / cancelled
// (confirmed by BookTable.jsx and MyReservations.jsx) — no separate "confirmed"
// status exists here, so this admin view sticks to the same three.
const Bookings = () => {
  const { profile } = useContext(SessionContext);
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const { data: resData, error } = await supabase
      .from('customer_reservations')
      .select('*, profiles(first_name, last_name, email)')
      .order('reservation_date', { ascending: false });
    if (error) console.error('RESERVATION FETCH ERROR:', error);

    const { data: tableData } = await supabase.from('tables').select('*');

    if (resData) setReservations(resData);
    if (tableData) setTables(tableData);
  };

  const updateStatus = async (id, newStatus) => {
    const { error } = await supabase
      .from('customer_reservations')
      .update({ status: newStatus })
      .eq('id', id);

    if (error) { alert(error.message); return; }

    const res = reservations.find(r => r.id === id);
    await supabase.from('audit_logs').insert({
      user_id: profile.id,
      action: newStatus === 'cancelled' ? 'CANCEL_RESERVATION' : 'COMPLETE_RESERVATION',
      table_name: 'customer_reservations',
      record_id: id,
      details: `Booking ${res?.booking_reference || id.slice(0, 8)} marked as ${newStatus} by ${profile.first_name} ${profile.last_name}`,
    });

    setReservations(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
  };

  const getTable = (id) => tables.find(t => t.id === id);
  const filtered = filterStatus === 'all' ? reservations : reservations.filter(r => r.status === filterStatus);

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Bookings</h1>
          <p className="text-gray-500 text-sm">Manage all table reservations</p>
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'completed', 'cancelled'].map(s => (
            <button key={s}
              onClick={() => setFilterStatus(s)}
              className={`btn btn-xs rounded-full capitalize ${filterStatus === s ? 'text-white' : 'btn-ghost border border-gray-300'}`}
              style={filterStatus === s ? { backgroundColor: '#204226' } : {}}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map(res => {
          const table = getTable(res.table_id);
          const cart = Array.isArray(res.pre_order) ? res.pre_order : [];
          return (
            <div key={res.id} className="border border-gray-200 rounded-xl p-5 bg-white">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="font-bold">{res.profiles?.first_name} {res.profiles?.last_name}</p>
                  <p className="text-xs text-gray-400 font-mono">{res.booking_reference}</p>
                </div>
                <span className={`badge capitalize ${statusBadge(res.status)}`}>{res.status}</span>
              </div>

              <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm text-gray-600 mb-3">
                <span>📅 {res.reservation_date}</span>
                <span>✉️ {res.profiles?.email}</span>
                <span>⏰ {res.start_time} - {res.end_time}</span>
                <span>👥 {res.num_players} player(s)</span>
                <span>🎱 Table {table?.table_number}</span>
                <span>💰 ₱{res.total_amount?.toFixed(2)}</span>
              </div>

              {cart.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-2 mb-3 text-xs text-gray-500">
                  Pre-order: {cart.map(c => `${c.product_name}${c.variant_name ? ` (${c.variant_name})` : ''} x${c.qty}`).join(', ')}
                </div>
              )}

              {res.status === 'pending' && (
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => updateStatus(res.id, 'completed')} className="btn btn-xs btn-success rounded-full">Mark Complete</button>
                  <button onClick={() => updateStatus(res.id, 'cancelled')} className="btn btn-xs btn-error rounded-full">Cancel</button>
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-sm">No {filterStatus === 'all' ? '' : filterStatus} reservations found.</p>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default Bookings;
