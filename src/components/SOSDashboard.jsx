import React from 'react';
import { AlertTriangle, MapPin, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

export default function SOSDashboard({ sosEvents, onAcknowledge }) {
  const activeCount = sosEvents.filter(e => !e.acknowledged).length;

  if (sosEvents.length === 0) return null;

  return (
    <div className="mb-6">
      {/* Section header */}
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
        <h2 className="text-sm font-semibold text-destructive uppercase tracking-wider">
          SOS Alerts
        </h2>
        {activeCount > 0 && (
          <span className="ml-auto px-2 py-0.5 rounded-full bg-destructive text-white text-xs font-bold">
            {activeCount} active
          </span>
        )}
      </div>

      <AnimatePresence>
        {sosEvents.map((event, i) => (
          <motion.div
            key={event.id}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ delay: i * 0.05 }}
            className={`mb-3 rounded-2xl border overflow-hidden ${
              event.acknowledged
                ? 'bg-card border-border opacity-60'
                : 'border-destructive/60 bg-destructive/10 coral-glow'
            }`}
          >
            {/* Top bar */}
            {!event.acknowledged && (
              <div className="bg-destructive/20 border-b border-destructive/30 px-4 py-2 flex items-center gap-2">
                <AlertTriangle size={14} className="text-destructive" />
                <span className="text-destructive text-xs font-bold uppercase tracking-wide">
                  Needs Immediate Attention
                </span>
              </div>
            )}

            <div className="p-4 flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                event.acknowledged ? 'bg-muted' : 'bg-destructive/20'
              }`}>
                <AlertTriangle size={20} className={event.acknowledged ? 'text-muted-foreground' : 'text-destructive'} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className={`font-bold text-base ${event.acknowledged ? 'text-muted-foreground' : 'text-destructive'}`}>
                    {event.acknowledged ? 'SOS — Resolved' : '🚨 SOS Alert'}
                  </p>
                  {!event.acknowledged && (
                    <button
                      onClick={() => onAcknowledge(event.id)}
                      className="text-xs font-semibold bg-destructive text-white rounded-lg px-3 py-1.5 hover:bg-destructive/80 transition-colors flex-shrink-0"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>

                <p className="text-sm text-foreground/80">{event.sender_name} sent an SOS</p>

                {event.latitude && (
                  <div className="flex items-center gap-1.5 mt-2 bg-background/50 rounded-lg px-2.5 py-1.5 w-fit">
                    <MapPin size={12} className="text-destructive/70 flex-shrink-0" />
                    <span className="text-xs font-mono text-muted-foreground">
                      {event.latitude.toFixed(5)}, {event.longitude.toFixed(5)}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-1 mt-2">
                  <Clock size={11} className="text-muted-foreground/50" />
                  <p className="text-xs text-muted-foreground/50">
                    {event.created_date ? formatDistanceToNow(new Date(event.created_date), { addSuffix: true }) : ''}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}