import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase, SUPER_ADMIN_EMAIL, ADMIN_EMAILS } from './supabase/supabaseClient';
import LoginPage from './pages/LoginPage.jsx';
import AuthCallback from './pages/AuthCallback.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Inventory from './pages/Inventory.jsx';
import DeletedItems from './pages/DeletedItems.jsx';
import Users from './pages/Users.jsx';
import Layout from './components/Layout.jsx';
import PasswordRecovery from "./pages/PasswordRecovery.jsx";

function App() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkAdminStatus = (email) => {
    if (!email) {
      setIsAdmin(false);
      return;
    }
    const e = email.toLowerCase();
    const superAdmin = (SUPER_ADMIN_EMAIL || "").toLowerCase();
    const admins = Array.isArray(ADMIN_EMAILS) ? ADMIN_EMAILS.map((a) => a.toLowerCase()) : [];
    setIsAdmin(e === superAdmin || admins.includes(e));
  };

  useEffect(() => {
    let mounted = true;

    // 1. Kunin ang initial session
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      if (!mounted) return;
      setSession(currentSession);
      checkAdminStatus(currentSession?.user?.email);
      setLoading(false);
    });

    // 2. Makinig sa auth changes (login/logout/OAuth callback)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!mounted) return;
      setSession(currentSession);
      checkAdminStatus(currentSession?.user?.email);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', sans-serif" }}>
        Loading Hope PMS...
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={!session ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
        <Route path="/login" element={!session ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
        <Route path="/register" element={!session ? <LoginPage /> : <Navigate to="/dashboard" replace />} />
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* Protected Routes for ALL logged in users */}
        <Route path="/dashboard" element={
          session ? <Layout><Dashboard /></Layout> : <Navigate to="/login" replace />
        } />

        <Route path="/inventory" element={
          session ? <Layout><Inventory /></Layout> : <Navigate to="/login" replace />
        } />

        {/* Restricted Routes: ADMIN & SUPERADMIN ONLY */}
        <Route path="/archive" element={
          session && isAdmin ? (
            <Layout><DeletedItems /></Layout>
          ) : (
            <Navigate to="/dashboard" replace />
          )
        } />

        <Route path="/users" element={
          session && isAdmin ? (
            <Layout><Users /></Layout>
          ) : (
            <Navigate to="/dashboard" replace />
          )
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

