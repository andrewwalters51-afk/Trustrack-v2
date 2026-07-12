import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { FamilyProvider, useFamily } from '@/lib/familyContext';
import Onboarding from './Onboarding';
import ParentMap from './ParentMap';
import ParentActivity from './ParentActivity';
import YoungAdultStatus from './YoungAdultStatus';
import YoungAdultActivity from './YoungAdultActivity';
import TestChildView from './TestChildView';
import BottomNav from '@/components/BottomNav';
import MobileHeader from '@/components/MobileHeader';
import CheckinBanner from '@/components/CheckinBanner';
import SosBanner from '@/components/SosBanner';
import LocationCheckBanner from '@/components/LocationCheckBanner';
import NotificationManager from '@/components/NotificationManager';

import Settings from './Settings';
import Account from './Account';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { motion, AnimatePresence } from 'framer-motion';

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 }
};

function AppShell({ currentUser }) {
  const { family, role, loading } = useFamily();

  const navigate = useNavigate();
  const [scrollPositions, setScrollPositions] = useState({});
  const [checkinBanner, setCheckinBanner] = useState(null);
  const [sosBanner, setSosBanner] = useState(null);
  const [locationCheckBanner, setLocationCheckBanner] = useState(null);
  const location = useLocation();

  // Ensure deep-linked sub-pages have the dashboard as a parent in the history stack
  useEffect(() => {
    const subPages = ['/home/settings', '/home/account'];
    if (
      subPages.includes(location.pathname) &&
      (!window.history.state || window.history.state.idx === 0)
    ) {
      const currentPath = location.pathname;
      navigate('/home/map', { replace: true });
      navigate(currentPath);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debug: log banner state changes
  useEffect(() => {
    console.log('🚨 SOS Banner state changed:', sosBanner ? 'SHOWING' : 'HIDDEN');
  }, [sosBanner]);

  useEffect(() => {
    console.log('✅ Checkin Banner state changed:', checkinBanner ? 'SHOWING' : 'HIDDEN');
  }, [checkinBanner]);

  // Track scroll position continuously
  const lastScrollRef = useRef(0);
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    const onScroll = () => {
      lastScrollRef.current = window.scrollY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Save previous route scroll position and restore current route's position
  useEffect(() => {
    if (prevPathRef.current !== location.pathname) {
      setScrollPositions(prev => ({
        ...prev,
        [prevPathRef.current]: lastScrollRef.current
      }));
      prevPathRef.current = location.pathname;
    }

    const saved = scrollPositions[location.pathname];
    const timer = setTimeout(() => {
      window.scrollTo(0, saved || 0);
    }, 60);
    return () => clearTimeout(timer);
  }, [location.pathname]);



  const handleDismissCheckin = async () => {
    if (!checkinBanner) return;
    await base44.entities.Notification.update(checkinBanner.id, { read: true });
    setCheckinBanner(null);
  };

  const handleDismissSos = async () => {
    if (!sosBanner) {
      console.log('⚠️ No SOS banner to dismiss');
      return;
    }
    console.log('✅ Dismissing SOS banner:', sosBanner.id);
    await base44.entities.Notification.update(sosBanner.id, { read: true });
    setSosBanner(null);
  };

  const handleDismissLocationCheck = async () => {
    if (!locationCheckBanner) return;
    await base44.entities.Notification.update(locationCheckBanner.id, { read: true });
    setLocationCheckBanner(null);
  };







  if (loading) return (
    <div className="fixed inset-0 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  if (!family) return <Onboarding currentUser={currentUser} />;

  if (!role) return null;

  // Determine header props based on current route
  const isRootRoute = location.pathname === '/home/map';
  const isSubPage = ['/home/settings', '/home/account'].includes(location.pathname);
  
  const headerTitle = isRootRoute 
    ? 'Trustrack'
    : location.pathname === '/home/settings' ? 'Settings'
    : location.pathname === '/home/activity' ? 'Activity' 
    : location.pathname === '/home/account' ? 'Account'
    : 'Trustrack';

  return (
    <div className="relative">
      {/* Notification subscriptions - only renders after loading completes */}
      <NotificationManager
        currentUser={currentUser}
        role={role}
        onSosBanner={setSosBanner}
        onCheckinBanner={setCheckinBanner}
        onLocationCheckBanner={setLocationCheckBanner}
      />

      <MobileHeader 
        title={headerTitle}
        showBack={isSubPage}
      />
      
      <AnimatePresence>
        {sosBanner && (
          <SosBanner key="sos-banner" notification={sosBanner} onDismiss={handleDismissSos} />
        )}
        {checkinBanner && (
          <CheckinBanner key="checkin-banner" notification={checkinBanner} onDismiss={handleDismissCheckin} />
        )}
        {locationCheckBanner && (
          <LocationCheckBanner key="location-banner" notification={locationCheckBanner} onDismiss={handleDismissLocationCheck} />
        )}
      </AnimatePresence>
      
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
              <Route path="map" element={<TestChildView />} />
              <Route path="activity" element={<YoungAdultActivity currentUser={currentUser} />} />
              <Route path="settings" element={<Settings currentUser={currentUser} />} />
              <Route path="account" element={<Account currentUser={currentUser} />} />
              <Route path="*" element={<Navigate to="/home/map" replace />} />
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
    <div className="fixed inset-0 flex items-center justify-center">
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