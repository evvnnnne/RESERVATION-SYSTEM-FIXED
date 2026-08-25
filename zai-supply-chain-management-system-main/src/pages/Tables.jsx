import React, { useState, useEffect, useContext } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';
import Input from '../components/forms/input';
import { MdTableBar, MdAdd, MdEdit, MdDelete } from 'react-icons/md';

// Same table fetch as the customer side's BookTable.jsx (tables, is_active,
// ordered by table_number) — this is admin CRUD on top of that same data.
const Tables = () => {
  const { profile } = useContext(SessionContext);
  const [tables, setTables] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTable, setEditingTable] = useState(null);

  useEffect(() => { fetchTables(); }, []);

  const fetchTables = async () => {
    const { data, error } = await supabase
      .from('tables')
      .select('*')
      .order('table_number', { ascending: true });
    if (error) console.error('TABLE FETCH ERROR:', error);
    if (data) setTables(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const form = {
      table_number: parseInt(formData.get('table_number')),
      price_per_hour: parseFloat(formData.get('price_per_hour')),
      price_per_half_hour: parseFloat(formData.get('price_per_half_hour')),
      is_active: formData.get('is_active') === 'on',
    };

    if (editingTable) {
      const { error } = await supabase.from('tables').update(form).eq('id', editingTable.id);
      if (error) { alert(error.message); return; }
    } else {
      const { error } = await supabase.from('tables').insert(form);
      if (error) { alert(error.message); return; }
    }

    await supabase.from('audit_logs').insert({
      user_id: profile.id,
      action: editingTable ? 'UPDATE_TABLE' : 'CREATE_TABLE',
      table_name: 'tables',
      details: `Table ${form.table_number} ${editingTable ? 'updated' : 'created'} by ${profile.first_name} ${profile.last_name}`,
    });

    setShowForm(false);
    setEditingTable(null);
    fetchTables();
  };

  const handleDelete = async (table) => {
    if (!confirm(`Delete Table ${table.table_number}?`)) return;
    const { error } = await supabase.from('tables').delete().eq('id', table.id);
    if (error) { alert(error.message); return; }
    await supabase.from('audit_logs').insert({
      user_id: profile.id, action: 'DELETE_TABLE', table_name: 'tables',
      details: `Table ${table.table_number} deleted by ${profile.first_name} ${profile.last_name}`,
    });
    setTables(prev => prev.filter(t => t.id !== table.id));
  };

  return (
    <AdminLayout>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Tables</h1>
          <p className="text-gray-500 text-sm">Manage billiard tables and pricing</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingTable(null); }} className="btn text-white rounded-full gap-2" style={{ backgroundColor: '#204226' }}>
          <MdAdd /> Add Table
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
            <h2 className="font-bold text-lg mb-4">{editingTable ? 'Edit Table' : 'Add Table'}</h2>
            <form onSubmit={handleSubmit}>
              <Input name="table_number" label="Table Number" type="number" placeholder="1" defaultValue={editingTable?.table_number} required />
              <Input name="price_per_hour" label="Price per Hour (₱)" type="number" placeholder="130" defaultValue={editingTable?.price_per_hour} required />
              <Input name="price_per_half_hour" label="Price per 30 min (₱)" type="number" placeholder="70" defaultValue={editingTable?.price_per_half_hour} required />
              <div className="flex items-center gap-2 mt-3 mb-4">
                <input type="checkbox" name="is_active" id="is_active" className="checkbox"
                  defaultChecked={editingTable ? editingTable.is_active : true} />
                <label htmlFor="is_active" className="text-sm">Active (visible for booking)</label>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => { setShowForm(false); setEditingTable(null); }} className="btn btn-ghost flex-1 rounded-full">Cancel</button>
                <button type="submit" className="btn text-white flex-1 rounded-full" style={{ backgroundColor: '#204226' }}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4">
        {tables.map(table => (
          <div key={table.id} className="border border-gray-200 rounded-xl p-5 bg-white">
            <div className="flex justify-between items-start mb-3">
              <div className="flex items-center gap-2">
                <MdTableBar className="text-2xl text-gray-600" />
                <span className="font-bold">Table {table.table_number}</span>
              </div>
              <span className={`badge badge-sm ${table.is_active ? 'badge-success' : 'badge-ghost'}`}>
                {table.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-sm text-gray-500">₱{table.price_per_hour}/hour</p>
            <p className="text-xs text-gray-400 mb-3">₱{table.price_per_half_hour}/30 min</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => { setEditingTable(table); setShowForm(true); }}
                className="btn btn-xs btn-ghost border border-gray-300 rounded-full gap-1"
              >
                <MdEdit /> Edit
              </button>
              {profile?.role === 'owner' && (
                <button onClick={() => handleDelete(table)} className="btn btn-xs btn-ghost text-red-500 border border-red-200 rounded-full gap-1">
                  <MdDelete /> Delete
                </button>
              )}
            </div>
          </div>
        ))}
        {tables.length === 0 && (
          <p className="col-span-3 text-center text-gray-400 py-10">No tables added yet.</p>
        )}
      </div>
    </AdminLayout>
  );
};

export default Tables;
