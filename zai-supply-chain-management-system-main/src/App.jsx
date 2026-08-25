import './App.css';
import { Routes, Route, Navigate, useNavigate } from "react-router";
import { useEffect, useState } from 'react'; // object destructuring
import { supabase } from './utils/supabase';
import { SessionContext } from './contexts/SessionContext';
import HomePage from './pages/HomePage';
import SignUp from './pages/SignUp';
import LogIn from './pages/LogIn';
import BookTable from './pages/BookTable';
import MyReservations from './pages/MyReservations';

// Admin
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Tables from './pages/Tables';
import Bookings from './pages/Bookings';
import Sales from './pages/Sales';
import Inventory from './pages/Inventory';
import Analytics from './pages/Analytics';
import AuditTrail from './pages/AuditTrail';

// ─── Protected Route for Admin/Staff/Owner ───────────────────────────────────
const AdminRoute = ({ session, profile, children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (session === null) return; // still resolving on first load
    if (!session) {
      navigate('/log-in');
    } else if (profile && !['owner', 'staff'].includes(profile.role)) {
      navigate('/'); // non-staff/owner get redirected to homepage
    }
  }, [session, profile, navigate]);

  if (!session || !profile) return null; // avoid flashing the page while loading

  return children;
};

// ─── Protected Route for Owner only (Analytics, Audit Trail) ────────────────
const OwnerRoute = ({ session, profile, children }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (session === null) return;
    if (!session) {
      navigate('/log-in');
    } else if (profile && profile.role !== 'owner') {
      navigate('/admin/dashboard'); // staff get bounced to dashboard, not homepage
    }
  }, [session, profile, navigate]);

  if (!session || !profile) return null;

  return children;
};

function App() {

  //state
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)

  // useEffect
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log("event", event);
        console.log("session", session);
        if (event === 'SIGNED_OUT') {
          setSession(null);
          setProfile(null);
        } else if (session) {
          setSession(session)
        }
      })
    return () => {
      subscription.unsubscribe()
    }
  }, []);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select()
        .eq("id", session.user.id)
        .maybeSingle();
      if (error) alert(error)
      if (data) {
        setProfile(data);
      }
    };
    if (session) {
      fetchProfile();
    }
  }, [session]);

  return (
    <SessionContext.Provider value={{ session, profile, setProfile }}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/sign-up" element={<SignUp />} />
        <Route path="/log-in" element={<LogIn />} />
        <Route path="/book" element={<BookTable />} />
        <Route path="/my-reservations" element={<MyReservations />} />

        {/* Admin Protected — staff can access all except Analytics/Audit Trail */}
        <Route path="/admin/dashboard" element={<AdminRoute session={session} profile={profile}><Dashboard /></AdminRoute>} />
        <Route path="/admin/pos" element={<AdminRoute session={session} profile={profile}><POS /></AdminRoute>} />
        <Route path="/admin/tables" element={<AdminRoute session={session} profile={profile}><Tables /></AdminRoute>} />
        <Route path="/admin/bookings" element={<AdminRoute session={session} profile={profile}><Bookings /></AdminRoute>} />
        <Route path="/admin/sales" element={<AdminRoute session={session} profile={profile}><Sales /></AdminRoute>} />
        <Route path="/admin/inventory" element={<AdminRoute session={session} profile={profile}><Inventory /></AdminRoute>} />

        {/* Owner only */}
        <Route path="/admin/analytics" element={<OwnerRoute session={session} profile={profile}><Analytics /></OwnerRoute>} />
        <Route path="/admin/audit-trail" element={<OwnerRoute session={session} profile={profile}><AuditTrail /></OwnerRoute>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </SessionContext.Provider>
  );
}

export default App
