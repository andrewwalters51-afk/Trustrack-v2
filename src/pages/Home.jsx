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
import CheckinBanner from '@/components/CheckinBanner';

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
  const [checkinBanner, setCheckinBanner] = useState(null);
  const location = useLocation();
  const audioContextRef = useRef(null);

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

  // Play happy ascending chime (C-major arpeggio)
  const playHappySound = () => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      const startTime = ctx.currentTime;
      
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        
        const noteStart = startTime + i * 0.1;
        gain.gain.setValueAtTime(0, noteStart);
        gain.gain.linearRampToValueAtTime(0.3, noteStart + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.4);
        
        osc.start(noteStart);
        osc.stop(noteStart + 0.4);
      });
    } catch (e) {}
  };

  // Subscribe to notifications for parents
  useEffect(() => {
    if (role !== 'parent' || !currentUser?.id) return;

    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      if (event.type === 'create' && event.data) {
        const notification = event.data;
        if (notification.type === 'checkin' && notification.recipient_id === currentUser.id && !notification.read) {
          setCheckinBanner(notification);
          playHappySound();
        }
      }
    });

    return () => unsubscribe();
  }, [role, currentUser?.id]);

  const handleDismissBanner = async () => {
    if (!checkinBanner) return;
    await base44.entities.Notification.update(checkinBanner.id, { read: true });
    setCheckinBanner(null);
  };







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
      
      <AnimatePresence>
        {checkinBanner && role === 'parent' && (
          <CheckinBanner notification={checkinBanner} onDismiss={handleDismissBanner} />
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