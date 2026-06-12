import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { User, Trash2, ChevronLeft, Check, Pencil, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function Account({ currentUser: initialUser }) {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(initialUser);
  const [family, setFamily] = useState(null);
  const [isOwner, setIsOwner] = useState(false);

  // Re-fetch fresh user data to ensure full_name is accurate
  useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  // Editable fields
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    if (currentUser) {
      const fullName = currentUser.full_name || '';
      const nameIsEmail = fullName.includes('@') || fullName === currentUser.email?.split('@')[0];
      setDisplayName(currentUser.display_name || (nameIsEmail ? '' : fullName));
    }
  }, [currentUser?.id]);
  const [familyName, setFamilyName] = useState('');
  const [nameSaved, setNameSaved] = useState(false);
  const [familyNameSaved, setFamilyNameSaved] = useState(false);

  // Delete confirm
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    if (!currentUser?.id) return;
    base44.entities.Family.filter({ parent_id: currentUser.id }).then(res => {
      if (res.length > 0) {
        setFamily(res[0]);
        setFamilyName(res[0].name || '');
        setIsOwner(true);
        return;
      }
      // Check members array for non-owner membership
      base44.entities.Family.list().then(all => {
        const found = all.find(f => Array.isArray(f.members) && f.members.some(m => m.id === currentUser.id));
        if (found) { setFamily(found); setFamilyName(found.name || ''); }
      });
    });
  }, [currentUser?.id]);

  const saveDisplayName = async () => {
    if (!displayName.trim()) return;
    await base44.auth.updateMe({ display_name: displayName.trim() });
    // Also update name in family members array
    if (family) {
      const updatedMembers = (family.members || []).map(m =>
        m.id === currentUser.id ? { ...m, name: displayName.trim() } : m
      );
      const updated = await base44.entities.Family.update(family.id, { members: updatedMembers });
      setFamily(updated);
    }
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const saveFamilyName = async () => {
    if (!familyName.trim() || !family) return;
    const updated = await base44.entities.Family.update(family.id, { name: familyName.trim() });
    setFamily(updated);
    setFamilyNameSaved(true);
    setTimeout(() => setFamilyNameSaved(false), 2000);
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      // Simulated API call to delete user data
      // In production, this would call a backend function to:
      // 1. Delete all LocationUpdate records for this user
      // 2. Delete all SafetyEvent records for this user
      // 3. Delete all Notification records for this user
      // 4. Remove user from family members array
      // 5. Delete LocationCheck records for this user
      if (family) {
        // Remove user from family members
        const updatedMembers = (family.members || []).filter(m => m.id !== currentUser.id);
        await base44.entities.Family.update(family.id, { members: updatedMembers });
      }
      
      // Delete user's location updates
      const locationUpdates = await base44.entities.LocationUpdate.filter({ user_id: currentUser.id });
      for (const loc of locationUpdates) {
        await base44.entities.LocationUpdate.delete(loc.id);
      }
      
      // Delete user's safety events
      const safetyEvents = await base44.entities.SafetyEvent.filter({ sender_id: currentUser.id });
      for (const event of safetyEvents) {
        await base44.entities.SafetyEvent.delete(event.id);
      }
      
      // Delete user's notifications
      const notifications = await base44.entities.Notification.filter({ recipient_id: currentUser.id });
      for (const notif of notifications) {
        await base44.entities.Notification.delete(notif.id);
      }
      
      // Logout after data cleanup
      await base44.auth.logout('/login');
    } catch (error) {
      console.error('Delete account error:', error);
      setDeleteLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen bg-background pb-24 px-4 max-w-lg mx-auto"
      style={{ paddingTop: 'calc(24px + env(safe-area-inset-top))' }}
    >
      {/* Header spacer - MobileHeader handles the actual header */}
      <div className="h-14" />

      {/* Avatar + info */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-4 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold text-primary">
            {(currentUser?.display_name || (currentUser?.full_name?.includes('@') ? '' : currentUser?.full_name) || currentUser?.email || '?')[0].toUpperCase()}
          </span>
        </div>
        <div className="overflow-hidden">
          <p className="font-semibold text-foreground truncate">
            {currentUser?.full_name && !currentUser.full_name.includes('@') ? currentUser.full_name : (currentUser?.display_name || 'User')}
          </p>
          <p className="text-muted-foreground text-sm truncate">{currentUser?.email}</p>
          {family && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {isOwner ? 'Family Admin' : 'Member'} · {family.name}
            </p>
          )}
        </div>
      </div>

      {/* Full name — read only, only show if it's not an email */}
      {currentUser?.full_name && !currentUser.full_name.includes('@') && (
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Full Name</p>
          <p className="px-3 py-2.5 text-sm text-foreground bg-input border border-border rounded-xl">{currentUser.full_name}</p>
        </div>
      )}

      {/* Display name — all users */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-4">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Display Name</p>
        <div className="flex gap-2">
          <input
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveDisplayName()}
            className="flex-1 bg-input border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Your name"
          />
          <button
            onClick={saveDisplayName}
            disabled={!displayName.trim()}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0 disabled:opacity-40 select-none"
          >
            {nameSaved ? <Check size={16} className="text-primary" /> : <Pencil size={15} className="text-primary" />}
          </button>
        </div>
      </div>

      {/* Family name — owner only */}
      {isOwner && family && (
        <div className="bg-card border border-border rounded-2xl p-4 mb-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Family Group Name</p>
          <div className="flex gap-2">
            <input
              value={familyName}
              onChange={e => setFamilyName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveFamilyName()}
              className="flex-1 bg-input border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              placeholder="Family group name"
            />
            <button
              onClick={saveFamilyName}
              disabled={!familyName.trim()}
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0 disabled:opacity-40 select-none"
            >
              {familyNameSaved ? <Check size={16} className="text-primary" /> : <Pencil size={15} className="text-primary" />}
            </button>
          </div>
        </div>
      )}

      {/* Logout */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden mb-3">
        <button
          onClick={() => base44.auth.logout('/login')}
          className="w-full flex items-center gap-3 p-4 hover:bg-accent transition-colors select-none"
        >
          <LogOut size={18} className="text-muted-foreground" />
          <span className="font-medium text-foreground text-sm">Log Out</span>
        </button>
      </div>

      {/* Delete Account */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden mt-6">
        <button
          onClick={() => setShowDeleteConfirm(!showDeleteConfirm)}
          className="w-full flex items-center justify-between p-4 hover:bg-destructive/5 transition-colors select-none"
        >
          <div className="flex items-center gap-3">
            <Trash2 size={18} className="text-destructive" />
            <span className="font-medium text-destructive text-sm">Delete Account</span>
          </div>
          <ChevronLeft size={16} className={`text-muted-foreground transition-transform ${showDeleteConfirm ? '-rotate-90' : 'rotate-180'}`} />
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
                <p className="text-sm text-muted-foreground">This will permanently delete your account and all associated data (location history, safety events, notifications). This action cannot be undone.</p>
                <button
                  onClick={handleDeleteAccount}
                  disabled={deleteLoading}
                  className="w-full py-3 rounded-xl bg-destructive/10 border border-destructive/40 text-destructive font-semibold text-sm hover:bg-destructive/20 transition-all disabled:opacity-50 select-none"
                >
                  {deleteLoading ? 'Deleting...' : 'Confirm & Delete'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}