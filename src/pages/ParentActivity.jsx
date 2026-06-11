import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { AlertTriangle, CheckCircle, MapPin, Clock, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import SOSDashboard from '@/components/SOSDashboard';

export default function ParentActivity({ currentUser }) {
  const { family } = useFamily();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef(0);
  const touchEndY = useRef(0);

  const loadEvents = async () => {
    if (!family?.id) return;
    const data = await base44.entities.SafetyEvent.filter({ family_id: family.id }, '-created_date', 50);
    setEvents(data);
  };

  useEffect(() => {
    if (!family?.id) return;
    loadEvents().then(() => setLoading(false));
    const unsub = base44.entities.SafetyEvent.subscribe((event) => {
      if (event.type === 'create' && event.data.family_id === family.id) {
        setEvents(prev => [event.data, ...prev]);
      }
    });
    return unsub;
  }, [family?.id]);

  const handleTouchStart = (e) => {
    if (window.scrollY === 0) touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (touchStartY.current > 0) touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = async () => {
    if (touchStartY.current - touchEndY.current < -100 && !refreshing) {
      setRefreshing(true);
      await loadEvents();
      setRefreshing(false);
    }
    touchStartY.current = 0;
    touchEndY.current = 0;
  };

  const acknowledge = async (eventId) => {
    await base44.entities.SafetyEvent.update(eventId, { acknowledged: true });
    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, acknowledged: true } : e));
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
      <p className="text-muted-foreground text-sm mb-6">SOS and check-in events from your family</p>

      {/* SOS Dashboard — active/pending alerts at the top */}
      <SOSDashboard
        sosEvents={events.filter(e => e.type === 'sos')}
        onAcknowledge={acknowledge}
      />

      {/* Divider if there are both SOS and check-in events */}
      {events.some(e => e.type === 'sos') && events.some(e => e.type === 'checkin') && (
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-primary/30" />
          <span className="text-xs text-primary font-medium">Check-ins</span>
          <div className="flex-1 h-px bg-primary/30" />
        </div>
      )}

      {events.filter(e => e.type === 'checkin').length === 0 && events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Clock size={24} className="text-primary" />
          </div>
          <p className="text-foreground font-medium">No events yet</p>
          <p className="text-muted-foreground text-sm mt-1">SOS and check-ins will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.filter(e => e.type === 'checkin').map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="p-4 rounded-2xl border bg-card border-border"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 bg-primary">
                  <CheckCircle size={18} className="text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-primary">✅ Check-In</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{event.message}</p>
                  {event.latitude && (
                    <div className="flex items-center gap-1 mt-1.5">
                      <MapPin size={11} className="text-muted-foreground/60" />
                      <span className="text-xs text-muted-foreground/60 font-mono">
                        {event.latitude.toFixed(4)}, {event.longitude.toFixed(4)}
                      </span>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground/50 mt-1.5">
                    {event.created_date ? formatDistanceToNow(new Date(event.created_date), { addSuffix: true }) : ''}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}