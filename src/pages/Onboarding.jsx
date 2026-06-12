import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { Users, ArrowRight, Copy, Check } from 'lucide-react';
import { motion } from 'framer-motion';

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

const inputClass = 'w-full bg-input border border-border rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/50 text-base';

export default function Onboarding({ currentUser }) {
  const { reload } = useFamily();
  const [step, setStep] = useState('choose'); // choose | parent-choose | create | created | join | parent-join | parent-join-confirm
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [parentJoinCode, setParentJoinCode] = useState('');
  const [foundFamily, setFoundFamily] = useState(null);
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

  const handleParentJoinLookup = async () => {
    if (!parentJoinCode.trim()) { setError('Please enter the invite code'); return; }
    setLoading(true);
    setError('');
    const families = await base44.entities.Family.filter({ invite_code: parentJoinCode.trim().toUpperCase() });
    if (families.length === 0) { setError('No family found with that code. Please check and try again.'); setLoading(false); return; }
    setFoundFamily(families[0]);
    setLoading(false);
    setStep('parent-join-confirm');
  };

  const handleParentJoinConfirm = async () => {
    setLoading(true);
    setError('');
    const fam = foundFamily;
    const memberName = currentUser.full_name || currentUser.email;
    const existingMembers = Array.isArray(fam.members) ? fam.members : [];
    const alreadyMember = existingMembers.some(m => m.id === currentUser.id);
    if (alreadyMember) { setError('You are already in this family.'); setLoading(false); return; }
    const updatedMembers = [...existingMembers, { id: currentUser.id, name: memberName, role: 'parent' }];
    await base44.entities.Family.update(fam.id, { members: updatedMembers });
    await reload();
    setLoading(false);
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
        key={step}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold font-heading text-primary tracking-tight mb-2">TrusTrack</h1>
          <p className="text-muted-foreground mt-2 text-sm">Connected. Transparent. Safe.</p>
        </div>

        {/* Step 1: Choose role */}
        {step === 'choose' && (
          <div className="space-y-3">
            <button
              onClick={() => { setError(''); setStep('parent-choose'); }}
              className="w-full p-5 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-all duration-200 text-left group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground text-base">I'm the Parent</p>
                  <p className="text-muted-foreground text-sm mt-1">Create or join a family group</p>
                </div>
                <ArrowRight size={18} className="text-primary group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
            <button
              onClick={() => { setError(''); setStep('join'); }}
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

        {/* Step 2 (parent): Create or join */}
        {step === 'parent-choose' && (
          <div className="space-y-3">
            <button onClick={() => setStep('choose')} className="text-muted-foreground text-sm hover:text-foreground mb-1 flex items-center gap-1">
              ← Back
            </button>
            <button
              onClick={() => { setError(''); setStep('create'); }}
              className="w-full p-5 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/15 transition-all duration-200 text-left group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground text-base">Start a new family group</p>
                  <p className="text-muted-foreground text-sm mt-1">Create a group and invite your child</p>
                </div>
                <ArrowRight size={18} className="text-primary group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
            <button
              onClick={() => { setError(''); setStep('parent-join'); }}
              className="w-full p-5 rounded-2xl bg-secondary/50 border border-border hover:bg-secondary transition-all duration-200 text-left group"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground text-base">Join an existing family group</p>
                  <p className="text-muted-foreground text-sm mt-1">Enter the family group invite code</p>
                </div>
                <ArrowRight size={18} className="text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>
        )}

        {/* Create family */}
        {step === 'create' && (
          <div className="space-y-4">
            <button onClick={() => setStep('parent-choose')} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">Family Name</label>
              <input
                value={familyName}
                onChange={e => setFamilyName(e.target.value)}
                placeholder="e.g. The Johnsons"
                className={inputClass}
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

        {/* Created — show invite code */}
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
            <p className="text-xs text-muted-foreground">Once they join, you'll both be connected and can start using TrusTrack.</p>
            <button
              onClick={reload}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all"
            >
              Continue to App
            </button>
          </div>
        )}

        {/* Parent join — enter code */}
        {step === 'parent-join' && (
          <div className="space-y-4">
            <button onClick={() => { setError(''); setStep('parent-choose'); }} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">Family Group Code</label>
              <input
                value={parentJoinCode}
                onChange={e => setParentJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character code"
                maxLength={6}
                className={`${inputClass} tracking-widest font-mono text-center text-xl`}
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <button
              onClick={handleParentJoinLookup}
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {loading ? 'Looking up...' : 'Find Family'}
            </button>
          </div>
        )}

        {/* Parent join — confirm */}
        {step === 'parent-join-confirm' && foundFamily && (
          <div className="space-y-4">
            <button onClick={() => { setError(''); setStep('parent-join'); }} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div className="p-5 rounded-2xl bg-card border border-primary/30 text-center">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Users size={22} className="text-primary" />
              </div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Family found</p>
              <p className="text-xl font-bold text-foreground">{foundFamily.name}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {(foundFamily.members || []).length} member{(foundFamily.members || []).length !== 1 ? 's' : ''}
              </p>
            </div>
            <p className="text-sm text-muted-foreground text-center">Would you like to join <span className="text-foreground font-medium">{foundFamily.name}</span>?</p>
            {error && <p className="text-destructive text-sm text-center">{error}</p>}
            <button
              onClick={handleParentJoinConfirm}
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {loading ? 'Joining...' : 'Yes, Join Family'}
            </button>
          </div>
        )}

        {/* Young adult join */}
        {step === 'join' && (
          <div className="space-y-4">
            <button onClick={() => { setError(''); setStep('choose'); }} className="text-muted-foreground text-sm hover:text-foreground flex items-center gap-1">
              ← Back
            </button>
            <div>
              <label className="text-sm font-medium text-muted-foreground block mb-2">Invite Code</label>
              <input
                value={joinCode}
                onChange={e => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character code"
                maxLength={6}
                className={`${inputClass} tracking-widest font-mono text-center text-xl`}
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