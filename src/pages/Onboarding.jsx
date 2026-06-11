import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { Shield, Users, ArrowRight, Copy, Check } from 'lucide-react';
import { motion } from 'framer-motion';

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function Onboarding({ currentUser }) {
  const { reload } = useFamily();
  const [step, setStep] = useState('choose'); // choose | create | join
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [createdFamily, setCreatedFamily] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!familyName.trim()) { setError('Please enter a family name'); return; }
    setLoading(true);
    setError('');
    const code = generateCode();
    const memberName = currentUser.full_name || currentUser.email;
    const fam = await base44.entities.Family.create({
      name: familyName.trim(),
      invite_code: code,
      parent_id: currentUser.id,
      parent_name: memberName,
      members: [{ id: currentUser.id, name: memberName, role: 'parent' }],
    });
    setCreatedFamily(fam);
    setInviteCode(code);
    setLoading(false);
    setStep('created');
  };

  const handleJoin = async () => {
    if (!joinCode.trim()) { setError('Please enter the invite code'); return; }
    setLoading(true);
    setError('');
    const families = await base44.entities.Family.filter({ invite_code: joinCode.trim().toUpperCase() });
    if (families.length === 0) { setError('Invalid invite code. Please check and try again.'); setLoading(false); return; }
    const fam = families[0];
    const memberName = currentUser.full_name || currentUser.email;
    const existingMembers = Array.isArray(fam.members) ? fam.members : [];
    const alreadyMember = existingMembers.some(m => m.id === currentUser.id);
    if (alreadyMember) { setError('You are already in this family.'); setLoading(false); return; }
    const updatedMembers = [...existingMembers, { id: currentUser.id, name: memberName, role: 'young_adult' }];
    // Keep legacy fields for first young adult for backward compat
    const updateData = { members: updatedMembers };
    if (!fam.young_adult_id) {
      updateData.young_adult_id = currentUser.id;
      updateData.young_adult_name = memberName;
    }
    await base44.entities.Family.update(fam.id, updateData);
    await reload();
    setLoading(false);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-10">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 teal-glow">
            <Shield size={32} className="text-primary" />
          </div>
          <h1 className="text-3xl font-bold font-heading text-foreground">SafeTrace</h1>
          <p className="text-muted-foreground mt-2 text-sm">Connected. Transparent. Safe.</p>
        </div>

        {step === 'choose' && (
          <div className="space-y-3">
            <button
              onClick={() => setStep('create')}
              className="w-full p-5 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-all duration-200 text-left group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground text-base">I'm the Parent</p>
                  <p className="text-muted-foreground text-sm mt-1">Create a family & generate invite code</p>
                </div>
                <ArrowRight size={18} className="text-primary group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
            <button
              onClick={() => setStep('join')}
              className="w-full p-5 rounded-2xl bg-secondary/50 border border-border hover:bg-secondary transition-all duration-200 text-left group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground text-base">I'm the Young Adult</p>
                  <p className="text-muted-foreground text-sm mt-1">Join with a parent's invite code</p>
                </div>
                <ArrowRight size={18} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>
        )}

        {step === 'create' && (
          <div className="space-y-4">
            <button onClick={() => setStep('choose')} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">Family Name</label>
              <input
                value={familyName}
                onChange={e => setFamilyName(e.target.value)}
                placeholder="e.g. The Johnsons"
                className="w-full bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-base"
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Family'}
            </button>
          </div>
        )}

        {step === 'created' && (
          <div className="space-y-4 text-center">
            <div className="p-6 rounded-2xl bg-card border border-border">
              <p className="text-muted-foreground text-sm mb-3">Share this code with your young adult</p>
              <div className="text-4xl font-bold font-mono text-primary tracking-widest mb-4">{inviteCode}</div>
              <button onClick={copyCode} className="flex items-center gap-2 mx-auto text-sm text-muted-foreground hover:text-foreground transition-colors">
                {copied ? <Check size={14} className="text-primary" /> : <Copy size={14} />}
                {copied ? 'Copied!' : 'Copy code'}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">Once they join, you'll both be connected and can start using SafeTrace.</p>
            <button
              onClick={reload}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all"
            >
              Continue to App
            </button>
          </div>
        )}

        {step === 'join' && (
          <div className="space-y-4">
            <button onClick={() => setStep('choose')} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">Invite Code</label>
              <input
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character code"
                maxLength={6}
                className="w-full bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-base tracking-widest font-mono text-center text-xl"
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <button
              onClick={handleJoin}
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {loading ? 'Joining...' : 'Join Family'}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}