import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Eye, Clock, Bell, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDistanceToNow, format } from 'date-fns';

// Helper to format time ago correctly
const timeAgo = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};
import BottomNav from '@/components/BottomNav';

export default function YoungAdultActivity() {
  const [currentUser, setCurrentUser] = useState(null);
  const [family, setFamily] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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

      const joined = await base44.entities.Family.filter({ young_adult_id: user.id });
      if (joined.length > 0) setFamily(joined[0]);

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
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>
  );

  return (
    <div 
      className="min-h-screen bg-background px-5 pb-28"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold font-heading text-foreground">Activity</h1>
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

          {notifications.map((notif, i) => (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="p-4 rounded-2xl bg-card border border-border"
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
                  <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
                  <p className="text-xs text-muted-foreground/50 mt-1.5 flex items-center gap-1">
                    <Clock size={10} />
                    {notif.created_date ? (() => {
                      const date = new Date(notif.created_date);
                      const now = new Date();
                      const diffMs = now - date;
                      const diffMins = Math.floor(diffMs / 60000);
                      const diffHours = Math.floor(diffMins / 60);
                      const diffDays = Math.floor(diffHours / 24);
                      
                      if (diffMins < 1) return 'just now';
                      if (diffMins < 60) return `${diffMins}m ago`;
                      if (diffHours < 24) return `${diffHours}h ago`;
                      return `${diffDays}d ago`;
                    })() : ''}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      <BottomNav role="young_adult" />
    </div>
  );
}