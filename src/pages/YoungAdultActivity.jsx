import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Eye, Clock, Bell, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import Timestamp from '@/components/Timestamp';

import BottomNav from '@/components/BottomNav';
import MobileHeader from '@/components/MobileHeader';

export default function YoungAdultActivity() {
  const [currentUser, setCurrentUser] = useState(null);
  const [family, setFamily] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const loadNotifications = async (user) => {
    const data = await base44.entities.Notification.filter(
      { recipient_id: user.id },
      '-created_date',
      50
    );
    setNotifications(data);
    const unread = data.filter(n => !n.read);
    for (const n of unread) {
      await base44.entities.Notification.update(n.id, { read: true });
    }
  };

  useEffect(() => {
    const init = async () => {
      const user = await base44.auth.me();
      if (!user) { base44.auth.redirectToLogin(); return; }
      setCurrentUser(user);

      const famResponse = await base44.functions.invoke('getMyFamily', {});
      if (famResponse.data?.family) setFamily(famResponse.data.family);

      await loadNotifications(user);
      setLoading(false);

      const unsub = base44.entities.Notification.subscribe((event) => {
        if (event.type === 'create' && event.data.recipient_id === user.id) {
          setNotifications(prev => [event.data, ...prev]);
          base44.entities.Notification.update(event.data.id, { read: true });
        }
      });
      return unsub;
    };
    init();
  }, []);

  const handleTouchStart = (e) => {
    if (window.scrollY === 0) touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (touchStartY.current > 0) touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = async () => {
    if (touchStartY.current - touchEndY.current < -100 && !refreshing && currentUser) {
      setRefreshing(true);
      await loadNotifications(currentUser);
      setRefreshing(false);
    }
    touchStartY.current = 0;
    touchEndY.current = 0;
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div 
      className="min-h-screen px-5 pb-28"
      style={{ paddingTop: 'calc(80px + env(safe-area-inset-top))' }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <MobileHeader title="Activity" />
      <div className="flex items-center justify-between mb-1">
        {refreshing && <RefreshCw size={18} className="text-primary animate-spin" />}
      </div>
      <p className="text-muted-foreground text-sm mb-6">Your location check history</p>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <Bell size={24} className="text-muted-foreground" />
          </div>
          <p className="text-foreground font-medium">No activity yet</p>
          <p className="text-muted-foreground text-sm mt-1 text-center">You'll see a log here every time your location is checked</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-primary/5 border border-primary/20">
            <Eye size={14} className="text-primary flex-shrink-0" />
            <p className="text-xs text-muted-foreground">
              <span className="text-primary font-medium">Transparency first:</span> You can see every time your location was checked.
            </p>
          </div>

          {(showAll ? notifications : notifications.slice(0, 5)).map((notif, i) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="p-4 rounded-2xl bg-card/65 border border-border"
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  notif.type === 'location_checked' ? 'bg-muted' : 'bg-primary/10'
                }`}>
                  {notif.type === 'location_checked'
                    ? <Eye size={16} className="text-muted-foreground" />
                    : <Bell size={16} className="text-primary" />
                  }
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm text-foreground">{notif.title}</p>
                  {notif.sender_name && (
                    <p className="text-xs text-muted-foreground/70 mt-0.5 flex items-center gap-1">
                      <span>by {notif.sender_name}</span>
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
                  <p className="text-xs text-muted-foreground/50 mt-1.5 flex items-center gap-1">
                    <Clock size={10} />
                    <Timestamp utcTimestamp={notif.created_date} label={`Notification ${notif.id}`} />
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
          {notifications.length > 5 && !showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="w-full py-3 rounded-xl bg-card/65 border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors select-none"
            >
              See All Activity ({notifications.length})
            </button>
          )}
        </div>
      )}
      <BottomNav role="young_adult" />
    </div>
  );
}