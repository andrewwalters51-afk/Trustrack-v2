import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { AlertTriangle, CheckCircle, MapPin, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

export default function ParentActivity({ currentUser }) {
  const { family } = useFamily();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!family?.id) return;
    const load = async () => {
      const data = await base44.entities.SafetyEvent.filter({ family_id: family.id }, '-created_date', 50);
      setEvents(data);
      setLoading(false);
    };
    load();
    const unsub = base44.entities.SafetyEvent.subscribe((event) => {
      if (event.type === 'create' && event.data.family_id === family.id) {
        setEvents(prev => [event.data, ...prev]);
      }
    });
    return unsub;
  }, [family?.id]);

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
    <div className="min-h-screen bg-background px-5 pt-12 pb-28">
      <h1 className="text-xl font-bold font-heading text-foreground mb-1">Activity</h1>
      <p className="text-muted-foreground text-sm mb-6">SOS and check-in events from {family?.young_adult_name || 'young adult'}</p>

      {events.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <Clock size={24} className="text-muted-foreground" />
          </div>
          <p className="text-foreground font-medium">No events yet</p>
          <p className="text-muted-foreground text-sm mt-1">SOS and check-ins will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event, i) => (
            <motion.div
              key={event.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className={`p-4 rounded-2xl border transition-all ${
                event.type === 'sos' && !event.acknowledged
                  ? 'bg-destructive/10 border-destructive/50'
                  : 'bg-card border-border'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  event.type === 'sos' ? 'bg-destructive/20' : 'bg-primary/10'
                }`}>
                  {event.type === 'sos'
                    ? <AlertTriangle size={18} className="text-destructive" />
                    : <CheckCircle size={18} className="text-primary" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`font-semibold text-sm ${event.type === 'sos' ? 'text-destructive' : 'text-primary'}`}>
                      {event.type === 'sos' ? '🚨 SOS Alert' : '✅ Check-In'}
                    </p>
                    {!event.acknowledged && event.type === 'sos' && (
                      <button
                        onClick={() => acknowledge(event.id)}
                        className="text-xs text-muted-foreground border border-border rounded-lg px-2.5 py-1 hover:text-foreground hover:border-foreground/20 transition-colors"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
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