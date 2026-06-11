import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { FamilyProvider, useFamily } from '@/lib/familyContext';
import Onboarding from './Onboarding';
import ParentMap from './ParentMap';
import ParentActivity from './ParentActivity';
import YoungAdultStatus from './YoungAdultStatus';
import YoungAdultActivity from './YoungAdultActivity';
import BottomNav from '@/components/BottomNav';
import NotificationToast from '@/components/NotificationToast';
import Settings from './Settings';
import Account from './Account';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

function AppShell({ currentUser }) {
  const { family, role, loading } = useFamily();
  const [toasts, setToasts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const location = useLocation();

  // Listen for incoming notifications in real-time
  useEffect(() => {
    if (!currentUser?.id || !family?.id) return;
    const unsub = base44.entities.Notification.subscribe(async (event) => {
      if (event.type === 'create' && event.data.recipient_id === currentUser.id) {
        setToasts(prev => [...prev, event.data]);
        setUnreadCount(c => c + 1);
      }
    });
    return unsub;
  }, [currentUser?.id, family?.id]);

  // Reset unread count when visiting activity
  useEffect(() => {
    if (location.pathname === '/activity') setUnreadCount(0);
  }, [location.pathname]);

  if (loading) return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!family) return <Onboarding currentUser={currentUser} />;

  if (!role) return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="relative">
      {/* Toast notifications */}
      <div className="fixed top-4 left-4 right-4 z-50 flex flex-col gap-2 items-center pointer-events-none">
        <div className="pointer-events-auto flex flex-col gap-2 w-full max-w-sm mx-auto">
          {toasts.map(toast => (
            <NotificationToast
              key={toast.id}
              notification={toast}
              onDismiss={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
            />
          ))}
        </div>
      </div>

      <Routes>
        {role === 'parent' ? (
          <>
            <Route path="/map" element={<ParentMap currentUser={currentUser} />} />
            <Route path="/activity" element={<ParentActivity currentUser={currentUser} />} />
            <Route path="/settings" element={<Settings currentUser={currentUser} />} />
            <Route path="/account" element={<Account currentUser={currentUser} />} />
            <Route path="*" element={<Navigate to="/map" replace />} />
          </>
        ) : (
          <>
            <Route path="/activity" element={<YoungAdultActivity currentUser={currentUser} />} />
            <Route path="/settings" element={<Settings currentUser={currentUser} />} />
            <Route path="/account" element={<Account currentUser={currentUser} />} />
            <Route path="*" element={<Navigate to="/test-child" replace />} />
          </>
        )}
      </Routes>

      <BottomNav role={role} unreadCount={unreadCount} />
    </div>
  );
}

export default function Home() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    base44.auth.me().then(user => {
      setCurrentUser(user);
      setAuthLoading(false);
    }).catch(() => {
      base44.auth.redirectToLogin();
    });
  }, []);

  if (authLoading) return (
    <div className="fixed inset-0 flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!currentUser) return null;

  return (
    <FamilyProvider currentUser={currentUser}>
      <AppShell currentUser={currentUser} />
    </FamilyProvider>
  );
}