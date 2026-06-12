import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { motion } from 'framer-motion';

export default function SosBanner({ notification, onDismiss }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -100 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -100 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      className="fixed top-0 left-0 right-0 z-[55] flex justify-center px-4 pointer-events-none"
      style={{ paddingTop: 'calc(50px + env(safe-area-inset-top))' }}
    >
      <div className="bg-destructive/20 backdrop-blur-md border border-destructive/50 rounded-2xl p-5 shadow-lg max-w-md w-full pointer-events-auto">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-full bg-destructive/30 flex items-center justify-center flex-shrink-0">
            <AlertTriangle size={24} className="text-destructive" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-bold text-destructive">
              SOS Alert
            </p>
            <p className="text-sm text-foreground font-medium mt-1">
              {notification?.message || 'Your young adult needs help'}
            </p>
          </div>
          <button
            onClick={onDismiss}
            className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-destructive/30 transition-colors flex-shrink-0"
          >
            <X size={20} className="text-destructive" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}