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
import SosBanner from '@/components/SosBanner';
import LocationCheckBanner from '@/components/LocationCheckBanner';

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
  const [sosBanner, setSosBanner] = useState(null);
  const [locationCheckBanner, setLocationCheckBanner] = useState(null);
  const location = useLocation();
  const audioContextRef = useRef(null);

  // Debug: log banner state changes
  useEffect(() => {
    console.log('🚨 SOS Banner state changed:', sosBanner ? 'SHOWING' : 'HIDDEN');
  }, [sosBanner]);

  useEffect(() => {
    console.log('✅ Checkin Banner state changed:', checkinBanner ? 'SHOWING' : 'HIDDEN');
  }, [checkinBanner]);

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
      const notes = [523.25, 659.25, 783.99, 1046.50];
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

  // Play warning sound (low descending tones)
  const playWarningSound = () => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const notes = [300, 250, 200, 150];
      const startTime = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const noteStart = startTime + i * 0.2;
        gain.gain.setValueAtTime(0.4, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.5);
        osc.start(noteStart);
        osc.stop(noteStart + 0.5);
      });
    } catch (e) {}
  };

  // Play unhappy sound (dissonant low tones)
  const playUnhappySound = () => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const notes = [180, 170, 160];
      const startTime = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const noteStart = startTime + i * 0.3;
        gain.gain.setValueAtTime(0.3, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.6);
        osc.start(noteStart);
        osc.stop(noteStart + 0.6);
      });
    } catch (e) {}
  };



  // Subscribe to notifications for parents (SOS and check-in alerts)
  useEffect(() => {
    if (role !== 'parent' || !currentUser?.id) {
      console.log('⚠️ Not subscribing: role=', role, 'currentUser=', currentUser?.id);
      return;
    }

    console.log('👂 Parent subscribing to notifications for user:', currentUser.id);
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      console.log('🔔 Notification event received:', JSON.stringify(event, null, 2));
      console.log('🔔 Event type:', event.type);
      console.log('🔔 Event data exists:', !!event.data);
      if (event.type === 'create' && event.data) {
        const notification = event.data;
        console.log('📩 Notification object:', notification);
        console.log('🔍 notification.recipient_id:', notification.recipient_id);
        console.log('🔍 currentUser.id:', currentUser.id);
        console.log('🔍 Match check (recipient):', notification.recipient_id === currentUser.id);
        console.log('🔍 notification.read:', notification.read);
        console.log('🔍 Match check (not read):', !notification.read);
        console.log('🔍 notification.type:', notification.type);
        if (notification.recipient_id === currentUser.id && !notification.read) {
          console.log('✅ All checks passed! Type:', notification.type);
          if (notification.type === 'sos') {
            console.log('🚨🚨🚨 SETTING SOS BANNER 🚨🚨🚨');
            setSosBanner(notification);
            playWarningSound();
          } else if (notification.type === 'checkin') {
            console.log('✅ Setting checkin banner');
            setCheckinBanner(notification);
            playHappySound();
          }
        } else {
          console.log('❌ Condition failed - recipient match:', notification.recipient_id === currentUser.id, 'read check:', !notification.read);
        }
      } else {
        console.log('❌ Event type or data check failed');
      }
    });

    return () => {
      console.log('👋 Unsubscribing from notifications');
      unsubscribe();
    };
  }, [role, currentUser?.id]);

  // Subscribe to notifications for young adults (location check alerts)
  useEffect(() => {
    if (role !== 'young_adult' || !currentUser?.id) return;

    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      console.log('🔔 YA Notification event:', event);
      if (event.type === 'create' && event.data) {
        const notification = event.data;
        console.log('📩 YA Checking notification:', notification);
        if (
          notification.type === 'location_checked' &&
          notification.recipient_id === currentUser.id &&
          !notification.read
        ) {
          console.log('📍 Showing location check banner');
          setLocationCheckBanner(notification);
          playUnhappySound();
        }
      }
    });

    return () => unsubscribe();
  }, [role, currentUser?.id]);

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
        {sosBanner && role === 'parent' && (
          <SosBanner key="sos-banner" notification={sosBanner} onDismiss={handleDismissSos} />
        )}
        {checkinBanner && role === 'parent' && (
          <CheckinBanner key="checkin-banner" notification={checkinBanner} onDismiss={handleDismissCheckin} />
        )}
        {locationCheckBanner && role === 'young_adult' && (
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