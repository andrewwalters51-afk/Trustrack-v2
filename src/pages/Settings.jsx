import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Moon, Sun, Monitor, User, Trash2, Lock, ChevronRight, Copy, Check, Users, UserMinus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Settings({ currentUser }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [family, setFamily] = useState(null);
  const [copied, setCopied] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  const isOwner = family && currentUser && family.parent_id === currentUser.id;

  const handleRemoveMember = async (memberId) => {
    if (!family || removingId) return;
    setRemovingId(memberId);
    const updatedMembers = family.members.filter(m => m.id !== memberId);
    const updates = { members: updatedMembers };
    // Clear legacy fields if the removed member was the legacy young_adult
    if (family.young_adult_id === memberId) {
      const nextYA = updatedMembers.find(m => m.role === 'young_adult');
      updates.young_adult_id = nextYA?.id || null;
      updates.young_adult_name = nextYA?.name || null;
    }
    const updated = await base44.entities.Family.update(family.id, updates);
    setFamily(updated);
    setRemovingId(null);
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    base44.entities.Family.filter({ parent_id: currentUser.id }).then(res => {
      if (res.length > 0) { setFamily(res[0]); return; }
      base44.entities.Family.filter({ young_adult_id: currentUser.id }).then(res2 => {
        if (res2.length > 0) setFamily(res2[0]);
      });
    });
  }, [currentUser?.id]);

  const copyCode = () => {
    if (!family?.invite_code) return;
    navigator.clipboard.writeText(family.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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

      {/* Family Invite Code */}
      {family && (
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <Users size={15} className="text-muted-foreground" />
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Family Group</p>
          </div>
          <p className="text-sm font-semibold text-foreground mb-1">{family.name}</p>
          <p className="text-xs text-muted-foreground mb-3">Share this code so family members can join</p>
          <div className="flex items-center gap-2 mb-4">
            <div className="flex-1 bg-input border border-border rounded-xl px-4 py-2.5 font-mono text-base tracking-widest text-foreground text-center select-all">
              {family.invite_code}
            </div>
            <button
              onClick={copyCode}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0"
            >
              {copied ? <Check size={16} className="text-primary" /> : <Copy size={16} className="text-primary" />}
            </button>
          </div>
          {/* Members list */}
          {Array.isArray(family.members) && family.members.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Members</p>
              {family.members.map((m, i) => (
                <div key={m.id || i} className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                    m.role === 'parent' ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground'
                  }`}>
                    {m.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{m.name}</p>
                  </div>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    m.role === 'parent' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'
                  }`}>
                    {m.role === 'parent' ? 'Parent' : 'Young Adult'}
                  </span>
                  {/* Remove button — only owner can remove, can't remove themselves */}
                  {isOwner && m.id !== currentUser.id && (
                    <button
                      onClick={() => handleRemoveMember(m.id)}
                      disabled={removingId === m.id}
                      className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all flex-shrink-0 disabled:opacity-40"
                      title="Remove member"
                    >
                      <UserMinus size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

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