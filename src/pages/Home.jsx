import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { FamilyProvider, useFamily } from '@/lib/familyContext';
import Onboarding from './Onboarding';
import ParentMap from './ParentMap';
import ParentActivity from './ParentActivity';
import YoungAdultStatus from './YoungAdultStatus';
import YoungAdultActivity from './YoungAdultActivity';
import BottomNav from '@/components/BottomNav';
import MobileHeader from '@/components/MobileHeader';

import Settings from './Settings';
import Account from './Account';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

import { motion, AnimatePresence } from 'framer-motion';

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 }
};

function AppShell({ currentUser }) {
  const { family, role, loading } = useFamily();

  const [scrollPositions, setScrollPositions] = useState({});
  const location = useLocation();

  // Save scroll position before navigation
  useEffect(() => {
    const savePosition = () => {
      setScrollPositions(prev => ({
        ...prev,
        [location.pathname]: window.scrollY
      }));
    };
    window.addEventListener('beforeunload', savePosition);
    return () => window.removeEventListener('beforeunload', savePosition);
  }, [location.pathname]);

  // Restore scroll position on mount
  useEffect(() => {
    const savedPosition = scrollPositions[location.pathname];
    if (savedPosition !== undefined) {
      window.scrollTo(0, savedPosition);
    }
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

  // Determine header props based on current route
  const isRootRoute = role === 'parent' 
    ? location.pathname === '/home/map'
    : location.pathname === '/test-child';
  const isSubPage = ['/home/settings', '/home/account'].includes(location.pathname);
  
  const headerTitle = isRootRoute 
    ? 'Trustrack'
    : location.pathname === '/home/settings' ? 'Settings'
    : location.pathname === '/home/activity' ? 'Activity' 
    : location.pathname === '/home/account' ? 'Account'
    : 'Trustrack';

  return (
    <div className="relative">
      <MobileHeader 
        title={headerTitle}
        showBack={isSubPage}
      />
      <motion.div
        initial="initial"
        animate="animate"
        exit="exit"
        variants={pageVariants}
        transition={{ duration: 0.2 }}
        className="relative"
      >


      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          {role === 'parent' ? (
            <>
              <Route path="map" element={<ParentMap currentUser={currentUser} />} />
              <Route path="activity" element={<ParentActivity currentUser={currentUser} />} />
              <Route path="settings" element={<Settings currentUser={currentUser} />} />
              <Route path="account" element={<Account currentUser={currentUser} />} />
              <Route path="*" element={<Navigate to="/home/map" replace />} />
            </>
          ) : (
            <>
              <Route path="activity" element={<YoungAdultActivity currentUser={currentUser} />} />
              <Route path="settings" element={<Settings currentUser={currentUser} />} />
              <Route path="account" element={<Account currentUser={currentUser} />} />
              <Route path="*" element={<Navigate to="/test-child" replace />} />
            </>
          )}
        </Routes>
      </AnimatePresence>

      <BottomNav role={role} />
      </motion.div>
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