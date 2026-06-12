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
import NotificationToast from '@/components/NotificationToast';
import Settings from './Settings';
import Account from './Account';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Eye, X, Bell } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 }
};

function AppShell({ currentUser }) {
  const { family, role, loading } = useFamily();
  const [toasts, setToasts] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [locationCheckedBanner, setLocationCheckedBanner] = useState(null);
  const [sosBanner, setSosBanner] = useState(null);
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

  const playPingSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {}
  };

  const playSOSAlertSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Play 3 urgent beeps
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'square';
        const startTime = ctx.currentTime + i * 0.4;
        osc.frequency.setValueAtTime(600, startTime);
        gain.gain.setValueAtTime(0.5, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
        osc.start(startTime);
        osc.stop(startTime + 0.3);
      }
    } catch (e) {}
  };

  const playHappySound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      // Play cheerful ascending chime
      const notes = [523.25, 659.25, 783.99, 1046.50]; // C major arpeggio
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        const startTime = ctx.currentTime + i * 0.15;
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.4);
        osc.start(startTime);
        osc.stop(startTime + 0.4);
      });
    } catch (e) {}
  };

  // Listen for incoming notifications in real-time
  useEffect(() => {
    if (!currentUser?.id || !family?.id) return;
    const unsub = base44.entities.Notification.subscribe(async (event) => {
      if (event.type === 'create' && event.data.recipient_id === currentUser.id) {
        setToasts(prev => [...prev, event.data]);
        setUnreadCount(c => c + 1);
        // Special handling for location_checked - play sound and show banner
        if (event.data.type === 'location_checked' && role === 'young_adult') {
          playPingSound();
          setLocationCheckedBanner(event.data.message);
          setTimeout(() => setLocationCheckedBanner(null), 6000);
        }
        // SOS alert for parents - full-screen banner + urgent sound
        if (event.data.type === 'sos' && role === 'parent') {
          playSOSAlertSound();
          setSosBanner(event.data);
        }
        // Happy sound for child check-in
        if (event.data.type === 'checkin' && role === 'parent') {
          playHappySound();
        }
      }
    });
    return unsub;
  }, [currentUser?.id, family?.id, role]);

  // Reset unread count when visiting activity
  useEffect(() => {
    if (location.pathname === '/activity') setUnreadCount(0);
  }, [location.pathname]);

  const handleSosDismiss = async () => {
    if (!sosBanner) return;
    // Mark as read
    await base44.entities.Notification.update(sosBanner.id, { read: true });
    setSosBanner(null);
    // Navigate to activity page
    window.location.href = '/activity';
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
    ? (location.pathname === '/map' || location.pathname === '/')
    : (location.pathname === '/test-child' || location.pathname === '/');
  const isSubPage = ['/settings', '/account'].includes(location.pathname);
  
  const headerTitle = isRootRoute 
    ? 'Trustrack'
    : location.pathname === '/settings' ? 'Settings'
    : location.pathname === '/activity' ? 'Activity'
    : location.pathname === '/account' ? 'Account'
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
      {/* Location checked banner for young adults */}
      <AnimatePresence>
        {locationCheckedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-4 right-4 z-[60] max-w-sm mx-auto bg-card border border-primary/40 rounded-2xl p-4 flex items-center gap-3 shadow-lg teal-glow"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Eye size={16} className="text-primary" />
            </div>
            <p className="flex-1 text-sm font-medium text-foreground">{locationCheckedBanner}</p>
            <button onClick={() => setLocationCheckedBanner(null)} className="text-muted-foreground hover:text-foreground transition-colors">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SOS Alert Banner for parents - full-screen overlay */}
      <AnimatePresence>
        {sosBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-destructive/95 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-card rounded-3xl p-8 border-2 border-destructive shadow-2xl"
            >
              <div className="flex flex-col items-center text-center">
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                  className="w-20 h-20 rounded-full bg-destructive/20 flex items-center justify-center mb-6"
                >
                  <Bell size={40} className="text-destructive" />
                </motion.div>
                <h1 className="text-3xl font-bold text-destructive mb-2">🚨 SOS Alert</h1>
                <p className="text-lg font-semibold text-foreground mb-1">{sosBanner.title}</p>
                <p className="text-muted-foreground mb-6">{sosBanner.message}</p>
                <p className="text-xs text-muted-foreground/70 mb-8">
                  {sosBanner.created_date ? new Date(sosBanner.created_date).toLocaleString() : ''}
                </p>
                <button
                  onClick={handleSosDismiss}
                  className="w-full py-4 rounded-xl bg-destructive text-white font-bold text-lg hover:bg-destructive/90 transition-all pulse-ring"
                >
                  I'm on it
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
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
      </AnimatePresence>

      <BottomNav role={role} unreadCount={unreadCount} />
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