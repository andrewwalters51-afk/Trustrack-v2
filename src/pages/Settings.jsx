import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Moon, Sun, Monitor, User, Trash2, Lock, ChevronRight, Copy, Check, Users, UserMinus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function Settings({ currentUser }) {
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');
  const [colorTheme, setColorTheme] = useState(() => localStorage.getItem('colorTheme') || 'teal');
  const [showPrivacy, setShowPrivacy] = useState(false);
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
    if (t === 'dark') {
      document.documentElement.classList.add('dark');
    } else if (t === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const colorThemes = {
    teal: { primary: '#14b8a6', name: 'Teal' },
    indigo: { primary: '#6366f1', name: 'Indigo' },
    rose: { primary: '#f43f5e', name: 'Rose' },
    amber: { primary: '#f59e0b', name: 'Amber' },
  };

  const applyColorTheme = (color) => {
    setColorTheme(color);
    localStorage.setItem('colorTheme', color);
    const root = document.documentElement;
    const hsl = hexToHSL(colorThemes[color].primary);
    root.style.setProperty('--primary', hsl);
  };

  const hexToHSL = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return '170 100% 42%';
    const r = parseInt(result[1], 16) / 255;
    const g = parseInt(result[2], 16) / 255;
    const b = parseInt(result[3], 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 50)}%`;
  };

  // Apply theme on mount
  useEffect(() => {
    applyTheme(theme);
    applyColorTheme(colorTheme);
  }, []);

  const themeOptions = [
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div 
      className="min-h-screen bg-background pb-24 px-4 max-w-lg mx-auto"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {/* Header spacer - MobileHeader handles the actual header */}
      <div className="h-14" />

      {/* Account Info — tappable, goes to Account page */}
      <button
        onClick={() => navigate('/account')}
        className="w-full bg-card border border-border rounded-2xl p-4 mb-4 flex items-center gap-4 hover:bg-accent/40 transition-colors text-left select-none"
      >
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <span className="text-xl font-bold text-primary">
            {(currentUser?.full_name || currentUser?.email || '?')[0].toUpperCase()}
          </span>
        </div>
        <div className="flex-1 overflow-hidden">
          <p className="font-semibold text-foreground truncate">{currentUser?.full_name || 'User'}</p>
          <p className="text-muted-foreground text-sm truncate">{currentUser?.email}</p>
        </div>
        <ChevronRight size={16} className="text-muted-foreground flex-shrink-0" />
      </button>

      {/* Theme */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Appearance</p>
        <div className="flex gap-2">
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => applyTheme(value)}
              className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all duration-150 select-none ${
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

      {/* Color Themes */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Color Theme</p>
        <div className="flex gap-3">
          <button
            onClick={() => applyColorTheme('teal')}
            className={`w-10 h-10 rounded-full border-2 shadow-md hover:scale-110 transition-transform ${
              colorTheme === 'teal' ? 'border-primary scale-110' : 'border-white'
            }`}
            style={{ backgroundColor: colorThemes.teal.primary }}
            title="Teal"
          />
          <button
            onClick={() => applyColorTheme('indigo')}
            className={`w-10 h-10 rounded-full border-2 shadow-md hover:scale-110 transition-transform ${
              colorTheme === 'indigo' ? 'border-primary scale-110' : 'border-white'
            }`}
            style={{ backgroundColor: colorThemes.indigo.primary }}
            title="Indigo"
          />
          <button
            onClick={() => applyColorTheme('rose')}
            className={`w-10 h-10 rounded-full border-2 shadow-md hover:scale-110 transition-transform ${
              colorTheme === 'rose' ? 'border-primary scale-110' : 'border-white'
            }`}
            style={{ backgroundColor: colorThemes.rose.primary }}
            title="Rose"
          />
          <button
            onClick={() => applyColorTheme('amber')}
            className={`w-10 h-10 rounded-full border-2 shadow-md hover:scale-110 transition-transform ${
              colorTheme === 'amber' ? 'border-primary scale-110' : 'border-white'
            }`}
            style={{ backgroundColor: colorThemes.amber.primary }}
            title="Amber"
          />
        </div>
      </div>

      {/* Family Invite Code */}
      {family && (
        <div className="bg-card border border-border rounded-xl p-3 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <Users size={13} className="text-muted-foreground" />
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">Family Group</p>
          </div>
          <p className="text-xs font-semibold text-foreground mb-2">{family.name}</p>
          <div className="flex items-center gap-2 mb-3">
            <div className="flex-1 bg-input border border-border rounded-lg px-3 py-1.5 font-mono text-sm tracking-widest text-foreground text-center select-all">
              {family.invite_code}
            </div>
            <button
              onClick={copyCode}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0 select-none"
            >
              {copied ? <Check size={14} className="text-primary" /> : <Copy size={14} className="text-primary" />}
            </button>
          </div>
          {/* Members list */}
          {Array.isArray(family.members) && family.members.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider mb-1">Members</p>
              {family.members.map((m, i) => (
                <div key={m.id || i} className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold ${
                    m.role === 'parent' ? 'bg-primary/20 text-primary' : 'bg-secondary text-muted-foreground'
                  }`}>
                    {m.name?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground truncate">{m.name}</p>
                  </div>
                  <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded-full ${
                    m.role === 'parent' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'
                  }`}>
                    {m.role === 'parent' ? 'Parent' : 'Young Adult'}
                  </span>
                  {isOwner && m.id !== currentUser.id && (
                    <button
                      onClick={() => handleRemoveMember(m.id)}
                      disabled={removingId === m.id}
                      className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all flex-shrink-0 disabled:opacity-40"
                      title="Remove member"
                    >
                      <UserMinus size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Data Privacy */}
      <div className="bg-card border border-border rounded-2xl mb-4 overflow-hidden">
        <button
          onClick={() => setShowPrivacy(!showPrivacy)}
          className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors select-none"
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


    </div>
  );
}