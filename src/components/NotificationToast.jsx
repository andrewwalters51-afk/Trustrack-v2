import React, { useEffect, useState } from 'react';
import { AlertTriangle, MapPin, CheckCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationToast({ notification, onDismiss }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 300);
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  const icons = {
    sos: <AlertTriangle size={18} className="text-destructive" />,
    checkin: <CheckCircle size={18} className="text-primary" />,
    location_checked: <MapPin size={18} className="text-primary" />,
  };

  const borderColors = {
    sos: 'border-destructive/50',
    checkin: 'border-primary/50',
    location_checked: 'border-primary/30',
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          className={`flex items-start gap-3 p-4 rounded-xl bg-card border ${borderColors[notification.type] || 'border-border'} shadow-lg max-w-sm`}
        >
          <div className="mt-0.5">{icons[notification.type]}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground">{notification.title}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{notification.message}</p>
          </div>
          <button onClick={() => { setVisible(false); setTimeout(onDismiss, 300); }} className="text-muted-foreground hover:text-foreground">
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}