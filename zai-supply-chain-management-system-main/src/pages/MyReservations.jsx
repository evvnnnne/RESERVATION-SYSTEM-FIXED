import React, {
  useState,
  useEffect,
  useContext,
} from 'react';
import { useNavigate } from 'react-router';
import {
  FaCalendarAlt,
  FaClock,
  FaUserFriends,
  FaUser,
  FaEnvelope,
  FaShoppingCart,
} from 'react-icons/fa';
import MainLayouts from '../layouts/MainLayout';
import { supabase } from '../utils/supabase';
import { SessionContext } from '../contexts/SessionContext';

const statusBadge = (status) => {
  const map = {
    pending: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
    confirmed: 'bg-green-100 text-green-700 border border-green-200',
    completed: 'bg-blue-100 text-blue-700 border border-blue-200',
    cancelled: 'bg-red-100 text-red-700 border border-red-200',
  };

  return map[status] || 'bg-gray-100 text-gray-600 border border-gray-200';
};


const formatBookingId = (id) => {
  if (!id) return 'ZBHB-00000000';

  const cleanId = String(id)
    .replace(/-/g, '')
    .toUpperCase();

  return `ZBHB-${cleanId.slice(0, 8)}`;
};


const formatTime = (time) => {
  if (!time) return '--:--';

  const [hours, minutes] = String(time).split(':');

  let hour = parseInt(hours, 10);

  if (Number.isNaN(hour)) {
    return time;
  }

  const period = hour >= 12 ? 'PM' : 'AM';

  hour = hour % 12 || 12;

  return `${hour}:${minutes} ${period}`;
};


const formatDate = (date) => {
  if (!date) return '--';

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return parsedDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};


const getCustomerName = (profile) => {
  if (!profile) return 'Customer';

  if (profile.first_name || profile.last_name) {
    return `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
  }

  return profile.name || profile.full_name || 'Customer';
};


const parsePreOrder = (preOrder) => {
  if (!preOrder) return [];

  if (Array.isArray(preOrder)) {
    return preOrder;
  }

  if (typeof preOrder === 'object') {
    return [preOrder];
  }

  if (typeof preOrder === 'string') {
    try {
      const parsed = JSON.parse(preOrder);

      return Array.isArray(parsed)
        ? parsed
        : parsed
          ? [parsed]
          : [];
    } catch {
      return [];
    }
  }

  return [];
};


const MyReservations = () => {
  const { session, profile } = useContext(SessionContext);

  const navigate = useNavigate();

  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);


  /*
   * Redirect user to login if there is no active session.
   */
  useEffect(() => {
    if (session === null) {
      navigate('/log-in');
    }
  }, [session, navigate]);


  /*
   * Fetch customer's reservations and table information.
   */
  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.id) return;

      setLoading(true);

      const { data: resData, error: resError } = await supabase
        .from('customer_reservations')
        .select('*')
        .eq('customer_id', profile.id)
        .order('reservation_date', {
          ascending: false,
        });

      if (resError) {
        console.error('Error fetching reservations:', resError);
      }

      const { data: tableData, error: tableError } = await supabase
        .from('tables')
        .select('*');

      if (tableError) {
        console.error('Error fetching tables:', tableError);
      }

      setReservations(resData || []);
      setTables(tableData || []);

      setLoading(false);
    };

    if (profile?.id) {
      fetchData();
    }
  }, [profile]);


  /*
   * Cancel reservation.
   */
  const handleCancel = async (reservationId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this reservation?'
    );

    if (!confirmed) return;

    const { data, error } = await supabase
      .from('customer_reservations')
      .update({
        status: 'cancelled',
      })
      .eq('id', reservationId)
      .select()
      .single();

    if (error) {
      window.alert(error.message);
      return;
    }

    if (data) {
      setReservations((prev) =>
        prev.map((reservation) =>
          reservation.id === reservationId
            ? {
                ...reservation,
                status: 'cancelled',
              }
            : reservation
        )
      );

      /*
       * Audit log.
       */
      await supabase
        .from('audit_logs')
        .insert({
          user_id: profile?.id,
          action: 'CANCEL_RESERVATION',
          table_name: 'customer_reservations',
          record_id: reservationId,
          details: `Customer ${getCustomerName(
            profile
          )} cancelled reservation ${reservationId}`,
        });
    }
  };


  const getTable = (tableId) => {
    return tables.find((table) => table.id === tableId);
  };


  /*
   * Active reservations exclude cancelled and completed.
   */
  const active = reservations.filter(
    (reservation) =>
      reservation.status !== 'cancelled' &&
      reservation.status !== 'completed'
  );


  /*
   * Past reservations.
   */
  const past = reservations.filter(
    (reservation) =>
      reservation.status === 'cancelled' ||
      reservation.status === 'completed'
  );


  const customerName = getCustomerName(profile);

  const customerEmail =
    profile?.email ||
    session?.user?.email ||
    'No email available';


  return (
    <MainLayouts>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">

        {/* Page Header */}
        <div className="text-center mb-7">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            My Reservations
          </h1>

          <p className="text-xs text-gray-500 mt-1">
            View and manage your table reservations
          </p>
        </div>


        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-12">
            <span className="loading loading-spinner loading-md text-green-700"></span>
          </div>
        )}


        {/* Active Reservations */}
        {!loading && active.length > 0 && (
          <section className="mb-8">

            <h2 className="text-xs font-bold text-gray-800 mb-3">
              Active Reservations
            </h2>


            <div className="space-y-4">

              {active.map((res) => {
                const table = getTable(res.table_id);

                const cart = parsePreOrder(res.pre_order);

                const totalAmount =
                  Number(res.total_amount) || 0;

                const balance = totalAmount * 0.5;


                return (
                  <div
                    key={res.id}
                    className="bg-white border border-gray-300 rounded-lg overflow-hidden shadow-sm"
                  >

                    {/* Reservation Header */}
                    <div className="px-4 pt-4">

                      <div className="flex items-start justify-between gap-3">

                        <div>
                          <div className="flex items-center gap-2">

                            <p className="text-sm font-bold text-gray-900">
                              Table {table?.table_number || '--'}
                            </p>

                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-semibold capitalize ${statusBadge(
                                res.status
                              )}`}
                            >
                              {res.status}
                            </span>

                          </div>

                          <p className="text-[10px] text-gray-500 mt-1">
                            Booking ID: {formatBookingId(res.id)}
                          </p>
                        </div>

                      </div>

                    </div>


                    {/* Reservation Details */}
                    <div className="px-4 py-3">

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">

                        <div className="flex items-center gap-2 text-[11px] text-gray-600">

                          <FaCalendarAlt className="text-gray-400 text-[10px]" />

                          <span>
                            Date: {formatDate(res.reservation_date)}
                          </span>

                        </div>


                        <div className="flex items-center gap-2 text-[11px] text-gray-600">

                          <FaUserFriends className="text-gray-400 text-[10px]" />

                          <span>
                            Players: {res.num_players || '--'}
                          </span>

                        </div>


                        <div className="flex items-center gap-2 text-[11px] text-gray-600">

                          <FaClock className="text-gray-400 text-[10px]" />

                          <span>
                            Time: {formatTime(res.start_time)} -{' '}
                            {formatTime(res.end_time)}
                          </span>

                        </div>


                        <div className="flex items-center gap-2 text-[11px] text-gray-600">

                          <FaUser className="text-gray-400 text-[10px]" />

                          <span className="truncate">
                            {customerName}
                          </span>

                        </div>

                      </div>


                      {/* Email */}
                      <div className="flex items-center gap-2 text-[11px] text-gray-600 mt-2">

                        <FaEnvelope className="text-gray-400 text-[10px]" />

                        <span className="truncate">
                          {customerEmail}
                        </span>

                      </div>

                    </div>


                    {/* Pre-order */}
                    {cart.length > 0 && (
                      <div className="mx-4 mb-3 bg-gray-50 border border-gray-100 rounded-md px-3 py-2.5">

                        <div className="flex items-center gap-2 mb-1.5">

                          <FaShoppingCart className="text-gray-400 text-[10px]" />

                          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wide">
                            Pre-ordered Food & Beverages
                          </p>

                        </div>


                        <div className="space-y-1">

                          {cart.map((item, index) => (
                            <div
                              key={
                                item.id ||
                                item.product_id ||
                                index
                              }
                              className="flex justify-between text-[10px] text-gray-600"
                            >

                              <span>
                                {item.product_name ||
                                  item.name ||
                                  'Item'}
                              </span>

                              <span className="font-medium">
                                x{item.qty || item.quantity || 1}
                              </span>

                            </div>
                          ))}

                        </div>

                      </div>
                    )}


                    {/* Payment */}
                    <div className="mx-4 border-t border-gray-100 pt-3 pb-3">

                      <div className="grid grid-cols-2 gap-4">

                        <div>
                          <p className="text-[10px] text-gray-700 uppercase tracking-wide">
                            Total Amount
                          </p>

                          <p className="text-xs font-bold text-gray-800 mt-0.5">
                            ₱{totalAmount.toFixed(2)}
                          </p>
                        </div>

                      </div>

                    </div>


                    {/* Cancel Button */}
                    {res.status === 'pending' && (
                      <div className="px-4 pb-4">

                        <button
                          type="button"
                          onClick={() => handleCancel(res.id)}
                          className="w-full h-7 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[12px] font-bold transition-colors duration-200"
                        >
                          Cancel
                        </button>

                      </div>
                    )}

                  </div>
                );
              })}

            </div>

          </section>
        )}


        {/* Past Reservations */}
        {!loading && past.length > 0 && (
          <section>

            <h2 className="text-xs font-bold text-gray-500 mb-3">
              Past Reservations
            </h2>


            <div className="space-y-3">

              {past.map((res) => {
                const table = getTable(res.table_id);

                return (
                  <div
                    key={res.id}
                    className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 opacity-75"
                  >

                    <div className="flex items-center justify-between gap-3">

                      <div>

                        <p className="text-xs font-semibold text-gray-700">
                          Table {table?.table_number || '--'}
                        </p>

                        <p className="text-[9px] text-gray-400 mt-1">
                          {formatDate(res.reservation_date)}
                          {' • '}
                          {formatTime(res.start_time)}
                          {' - '}
                          {formatTime(res.end_time)}
                        </p>

                        <p className="text-[8px] text-gray-400 mt-0.5">
                          {formatBookingId(res.id)}
                        </p>

                      </div>


                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-semibold capitalize ${statusBadge(
                          res.status
                        )}`}
                      >
                        {res.status}
                      </span>

                    </div>

                  </div>
                );
              })}

            </div>

          </section>
        )}


        {/* No Reservations */}
        {!loading && reservations.length === 0 && (
          <div className="text-center py-14">

            <div className="text-4xl mb-3">
              📋
            </div>

            <p className="text-sm font-semibold text-gray-700">
              No reservations yet.
            </p>

            <p className="text-xs text-gray-400 mt-1">
              Book a table to get started!
            </p>

            <button
              type="button"
              onClick={() => navigate('/book-table')}
              className="mt-4 px-5 py-2 bg-[#204226] hover:bg-[#17321c] text-white text-xs font-semibold rounded-md transition-colors"
            >
              Book a Table
            </button>

          </div>
        )}

      </div>
    </MainLayouts>
  );
};

export default MyReservations;