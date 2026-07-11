import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { AlertTriangle, CheckCircle, MapPin, Clock, RefreshCw, Trash2, User, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import Timestamp from '@/components/Timestamp';


export default function ParentActivity({ currentUser }) {
  const { family } = useFamily();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);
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
        setEvents((prev) => [event.data, ...prev]);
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
    try {
      await base44.entities.SafetyEvent.update(eventId, { acknowledged: true });
      setEvents((prev) => prev.map((e) => e.id === eventId ? { ...e, acknowledged: true } : e));
    } catch (error) {
      console.error('Failed to acknowledge event:', error.message);
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
    </div>);


  return (
    <div
      className="min-h-screen px-5 pb-28"
      style={{ paddingTop: 'calc(56px + env(safe-area-inset-top))' }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}>
      
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-xl font-bold font-heading text-foreground">Activity</h1>
        <div className="flex items-center gap-2">
          {refreshing && <RefreshCw size={18} className="text-primary animate-spin" />}
          <button
            onClick={async () => {
              for (const e of events) await base44.entities.SafetyEvent.delete(e.id);
              setEvents([]);
            }}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive border border-border hover:border-destructive/40 rounded-lg px-2.5 py-1.5 transition-colors select-none">
            
            <Trash2 size={13} />
            Clear
          </button>
        </div>
      </div>


      {events.length === 0 ?
      <div className="flex flex-col items-center justify-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Clock size={24} className="text-primary" />
          </div>
          <p className="text-foreground font-medium">No events yet</p>
          <p className="text-muted-foreground text-sm mt-1">SOS and check-ins will appear here</p>
        </div> :

      <div className="space-y-3">
          {(showAll ? events : events.slice(0, 5)).map((event, i) =>
        <motion.div
          key={event.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
          className={`p-4 rounded-2xl border bg-card/65 ${event.type === 'sos' ? 'border-destructive/40' : 'border-border'}`}>
          
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${event.type === 'sos' ? 'bg-destructive/15' : 'bg-primary'}`}>
                  {event.type === 'sos' ?
              <AlertTriangle size={18} className="text-destructive" /> :
              <CheckCircle size={18} className="text-primary-foreground" />
              }
                </div>
                <div className="flex-1 min-w-0 opacity-100">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-semibold text-sm ${event.type === 'sos' ? 'text-destructive' : 'text-primary'}`}>
                      {event.type === 'sos' ? '🚨 SOS Alert' : '✅ Check-In'}
                    </p>
                    {event.type === 'sos' && !event.acknowledged &&
                <button
                  onClick={() => acknowledge(event.id)}
                  className="text-xs text-destructive border border-destructive/40 rounded-lg px-2 py-0.5 hover:bg-destructive/10 transition-colors flex-shrink-0">
                  
                        Acknowledge
                      </button>
                }
                    {event.type === 'sos' && event.acknowledged &&
                <span className="text-xs text-muted-foreground">Acknowledged</span>
                }
                  </div>
                  {event.sender_name && (
                    <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <User size={10} />
                      <span>{event.sender_name}</span>
                      {event.sender_role && (
                        <span className="text-[10px] text-muted-foreground/70">
                          ({event.sender_role === 'parent' ? 'Parent' : 'Child'})
                        </span>
                      )}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground/70 mt-0.5">{event.message}</p>
                  {event.latitude &&
              <div className="flex items-center gap-1 mt-1.5">
                      <MapPin size={11} className="text-muted-foreground/60" />
                      <span className="text-xs text-muted-foreground/60 font-mono">
                        {event.latitude.toFixed(4)}, {event.longitude.toFixed(4)}
                      </span>
                    </div>
              }
                  <p className="text-xs text-muted-foreground/50 mt-1.5">
                    <Timestamp utcTimestamp={event.created_date} label={`SafetyEvent ${event.id}`} />
                  </p>
                </div>
              </div>
            </motion.div>
        )}
          {events.length > 5 && !showAll && (
            <button
              onClick={() => setShowAll(true)}
              className="w-full py-3 rounded-xl bg-card/65 border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors select-none flex items-center justify-center gap-2"
            >
              <ChevronDown size={16} />
              See All Activity ({events.length})
            </button>
          )}
        </div>
      }
    </div>);

}