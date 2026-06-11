import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Shield, Loader } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function ChildJoin() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Check if already linked as young adult — skip straight to dashboard
  useEffect(() => {
    const check = async () => {
      try {
        const user = await base44.auth.me();
        if (!user) return;
        // Only redirect if linked as young adult (not as a parent)
        const joined = await base44.entities.Family.filter({ young_adult_id: user.id });
        if (joined.length > 0) {
          window.location.href = '/test-child';
        }
      } catch (e) {
        // stay on page if check fails
      }
    };
    check();
  }, []);

  const handleJoin = async () => {
    if (code.trim().length < 6) { setError('Please enter the full 6-character code.'); return; }
    setLoading(true);
    setError('');
    const families = await base44.entities.Family.filter({ invite_code: code.trim().toUpperCase() });
    if (families.length === 0) {
      setError('Invalid invite code. Please check with your parent and try again.');
      setLoading(false);
      return;
    }
    const fam = families[0];
    const currentUser = await base44.auth.me();
    const memberName = currentUser.full_name || currentUser.email;
    const existingMembers = Array.isArray(fam.members) ? fam.members : [];
    const alreadyMember = existingMembers.some(m => m.id === currentUser.id);
    if (alreadyMember) {
      setError('You are already in this family.');
      setLoading(false);
      return;
    }
    const updatedMembers = [...existingMembers, { id: currentUser.id, name: memberName, role: 'young_adult' }];
    const updateData = { members: updatedMembers };
    if (!fam.young_adult_id) {
      updateData.young_adult_id = currentUser.id;
      updateData.young_adult_name = memberName;
    }
    await base44.entities.Family.update(fam.id, updateData);
    window.location.href = '/test-child';
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        {/* Branding */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
            <Shield size={32} className="text-primary" />
          </div>
          <h1 className="text-3xl font-bold font-heading text-foreground">SafeTrace</h1>
          <p className="text-muted-foreground mt-2 text-sm">Connected. Transparent. Safe.</p>
        </div>

        {/* Card */}
        <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-1">Join Your Family</h2>
            <p className="text-muted-foreground text-sm">Enter the 6-character invite code your parent shared with you.</p>
          </div>

          <div>
            <input
              value={code}
              onChange={e => { setCode(e.target.value.toUpperCase()); setError(''); }}
              onKeyDown={e => e.key === 'Enter' && handleJoin()}
              placeholder="XXXXXX"
              maxLength={6}
              autoCapitalize="characters"
              className="w-full bg-input border border-border rounded-xl px-4 py-4 text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:ring-2 focus:ring-primary/50 text-2xl tracking-[0.4em] font-mono text-center uppercase"
            />
            {error && (
              <p className="text-destructive text-sm mt-2">{error}</p>
            )}
          </div>

          <button
            onClick={handleJoin}
            disabled={loading || code.length < 6}
            className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <><Loader size={16} className="animate-spin" /> Joining...</> : 'Join Family'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}