import React from 'react';
import { MapPin, X } from 'lucide-react';
import { motion } from 'framer-motion';

export default function LocationCheckBanner({ notification, onDismiss }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -100 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed top-0 left-0 right-0 z-[55] flex justify-center px-4 pointer-events-none"
      style={{ paddingTop: 'calc(50px + env(safe-area-inset-top))' }}
    >
      <div className="bg-muted/80 backdrop-blur-md border border-border rounded-2xl p-4 shadow-lg max-w-md w-full pointer-events-auto">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-muted-foreground/20 flex items-center justify-center flex-shrink-0">
            <MapPin size={20} className="text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground">
              {notification?.sender_name || notification?.message?.split(' ')[0] || 'Your parent'}
            </p>
            <p className="text-sm text-muted-foreground font-medium mt-0.5">
              checked your location
            </p>
          </div>
          <button
            onClick={onDismiss}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-muted-foreground/20 transition-colors flex-shrink-0"
          >
            <X size={18} className="text-foreground" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}