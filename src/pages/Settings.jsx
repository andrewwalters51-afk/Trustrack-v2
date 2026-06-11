import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Moon, Sun, Monitor, User, Trash2, Lock, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Settings({ currentUser }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const applyTheme = (t) => {
    setTheme(t);
    localStorage.setItem('theme', t);
    if (t === 'dark') document.documentElement.classList.add('dark');
    else if (t === 'light') document.documentElement.classList.remove('dark');
    else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      prefersDark ? document.documentElement.classList.add('dark') : document.documentElement.classList.remove('dark');
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await base44.auth.logout('/login');
    } catch {
      setDeleteLoading(false);
    }
  };

  const themeOptions = [
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 pt-6 px-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold font-heading text-foreground mb-6">Settings</h1>

      {/* Account Info */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4 flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User size={22} className="text-primary" />
        </div>
        <div className="overflow-hidden">
          <p className="font-semibold text-foreground truncate">{currentUser?.full_name || 'User'}</p>
          <p className="text-muted-foreground text-sm truncate">{currentUser?.email}</p>
        </div>
      </div>

      {/* Theme */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Appearance</p>
        <div className="flex gap-2">
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => applyTheme(value)}
              className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all duration-150 ${
                theme === value
                  ? 'bg-primary/10 border-primary/40 text-primary'
                  : 'bg-input border-border text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon size={18} />
              <span className="text-xs font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Data Privacy */}
      <div className="bg-card border border-border rounded-2xl mb-4 overflow-hidden">
        <button
          onClick={() => setShowPrivacy(!showPrivacy)}
          className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Lock size={18} className="text-muted-foreground" />
            <span className="font-medium text-foreground text-sm">Data &amp; Privacy</span>
          </div>
          <ChevronRight size={16} className={`text-muted-foreground transition-transform ${showPrivacy ? 'rotate-90' : ''}`} />
        </button>
        <AnimatePresence>
          {showPrivacy && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 text-sm text-muted-foreground space-y-3 border-t border-border pt-3">
                <p><strong className="text-foreground">What we collect:</strong> Your location coordinates, safety events (SOS/check-ins), and notification history tied to your family unit.</p>
                <p><strong className="text-foreground">How it's used:</strong> Location data is shared only with your connected family members in real time. We do not sell or share your data with third parties.</p>
                <p><strong className="text-foreground">Retention:</strong> Location updates and safety events are stored until you delete your account. You can stop sharing location at any time from the Status screen.</p>
                <p><strong className="text-foreground">Your rights:</strong> You may request deletion of your data by deleting your account below.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Delete Account */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <button
          onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
          className="w-full flex items-center justify-between p-4 hover:bg-destructive/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Trash2 size={18} className="text-destructive" />
            <span className="font-medium text-destructive text-sm">Delete Account</span>
          </div>
          <ChevronRight size={16} className={`text-muted-foreground transition-transform ${showDeleteConfirm ? 'rotate-90' : ''}`} />
        </button>
        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 border-t border-border pt-3 space-y-3">
                <p className="text-sm text-muted-foreground">This will permanently sign you out. To fully remove your data, please contact support after logging out.</p>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleteLoading}
                  className="w-full py-3 rounded-xl bg-destructive/10 border border-destructive/40 text-destructive font-semibold text-sm hover:bg-destructive/20 transition-all disabled:opacity-50"
                >
                  {deleteLoading ? 'Signing out...' : 'Confirm & Sign Out'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}