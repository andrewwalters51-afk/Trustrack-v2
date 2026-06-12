import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { AlertTriangle, CheckCircle, MapPin, Shield, Loader, Eye, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function YoungAdultStatus({ currentUser }) {
  const { family } = useFamily();
  const [sharing, setSharing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [sosLoading, setSosLoading] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [recentAction, setRecentAction] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [locationCheckedBanner, setLocationCheckedBanner] = useState(null);
  const intervalRef = useRef(null);

  const playPingSound = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.5);
    } catch (e) {}
  };

  useEffect(() => {
    if (!currentUser?.id) return;
    const unsub = base44.entities.Notification.subscribe((event) => {
      if (
        event.type === 'create' &&
        event.data.recipient_id === currentUser.id &&
        event.data.type === 'location_checked'
      ) {
        playPingSound();
        setLocationCheckedBanner(event.data.message);
        setTimeout(() => setLocationCheckedBanner(null), 6000);
      }
    });
    return unsub;
  }, [currentUser?.id]);

  const getAndUploadLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error('Geolocation not supported')); return; }
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
    });
  };

  const shareLocation = async () => {
    if (!family?.id) return;
    try {
      const pos = await getAndUploadLocation();
      const { latitude, longitude, accuracy } = pos.coords;
      const update = await base44.entities.LocationUpdate.create({
        family_id: family.id,
        user_id: currentUser.id,
        latitude,
        longitude,
        accuracy,
      });
      setLastUpdate(update);
      setLocationError('');
    } catch (e) {
      setLocationError('Location access denied or unavailable.');
    }
  };

  const startSharing = async () => {
    setSharing(true);
    await shareLocation();
    intervalRef.current = setInterval(shareLocation, 30000);
  };

  const stopSharing = () => {
    setSharing(false);
    clearInterval(intervalRef.current);
  };

  useEffect(() => {
    if (family?.id) startSharing();
    return () => clearInterval(intervalRef.current);
  }, [family?.id]);

  const sendSOS = async () => {
    setSosLoading(true);
    let lat, lng;
    try {
      const pos = await getAndUploadLocation();
      lat = pos.coords.latitude; lng = pos.coords.longitude;
    } catch (e) {}
    await base44.entities.SafetyEvent.create({
      family_id: family.id,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name || currentUser.email,
      type: 'sos',
      latitude: lat,
      longitude: lng,
      message: 'NEEDS HELP',
    });
    const sosParentIds = (family.members || []).filter(m => m.role === 'parent').map(m => m.id);
    if (sosParentIds.length === 0 && family.parent_id) sosParentIds.push(family.parent_id);
    for (const pid of sosParentIds) {
      await base44.entities.Notification.create({
        family_id: family.id,
        recipient_id: pid,
        type: 'sos',
        title: '🚨 SOS Alert',
        message: `${currentUser.full_name || 'Your young adult'} needs help! Check the app immediately.`,
        read: false,
      });
    }
    setRecentAction('sos');
    setTimeout(() => setRecentAction(null), 4000);
    setSosLoading(false);
  };

  const sendCheckIn = async () => {
    setCheckinLoading(true);
    let lat, lng;
    try {
      const pos = await getAndUploadLocation();
      lat = pos.coords.latitude; lng = pos.coords.longitude;
    } catch (e) {}
    await base44.entities.SafetyEvent.create({
      family_id: family.id,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name || currentUser.email,
      type: 'checkin',
      latitude: lat,
      longitude: lng,
      message: "I'm safe",
    });
    const checkinParentIds = (family.members || []).filter(m => m.role === 'parent').map(m => m.id);
    if (checkinParentIds.length === 0 && family.parent_id) checkinParentIds.push(family.parent_id);
    for (const pid of checkinParentIds) {
      await base44.entities.Notification.create({
        family_id: family.id,
        recipient_id: pid,
        type: 'checkin',
        title: '✅ Check-In',
        message: `${currentUser.full_name || 'Your young adult'} checked in — they're safe.`,
        read: false,
      });
    }
    setRecentAction('checkin');
    setTimeout(() => setRecentAction(null), 4000);
    setCheckinLoading(false);
  };

  const lastSeen = lastUpdate?.created_date ? new Date(lastUpdate.created_date) : null;

  return (
    <div className="min-h-screen bg-background flex flex-col px-5 pt-12 pb-28">
      {/* Location checked banner */}
      <AnimatePresence>
        {locationCheckedBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-4 left-4 right-4 z-50 max-w-sm mx-auto bg-card border border-primary/40 rounded-2xl p-4 flex items-center gap-3 shadow-lg teal-glow"
          >
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Eye size={16} className="text-primary" />
            </div>
            <p className="flex-1 text-sm font-medium text-foreground">{locationCheckedBanner}</p>
            <button onClick={() => setLocationCheckedBanner(null)} className="text-muted-foreground hover:text-foreground transition-colors">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-xl font-bold font-heading text-foreground">My Status</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {family?.parent_name ? `Connected to ${family.parent_name}` : 'Not connected yet'}
        </p>
      </div>

      {/* Sharing status */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-3 h-3 rounded-full ${sharing ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
          <span className="font-semibold text-sm text-foreground">
            {sharing ? 'Location sharing active' : 'Location sharing off'}
          </span>
        </div>

        {locationError && (
          <p className="text-destructive text-xs mb-3 bg-destructive/10 rounded-lg px-3 py-2">{locationError}</p>
        )}

        <div className="flex items-center gap-2 text-xs text-primary/80">
          <Shield size={13} />
          <span>Your parent is notified every time they check your location</span>
        </div>

        {lastSeen && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
            <MapPin size={13} />
            <span>Last shared at {lastSeen.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          {sharing ? (
            <button onClick={stopSharing} className="text-xs text-primary bg-primary/10 border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/20 transition-colors">
              Pause Sharing
            </button>
          ) : (
            <button onClick={startSharing} className="text-xs text-primary bg-primary/10 border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/20 transition-colors">
              Resume Sharing
            </button>
          )}
        </div>
      </div>

      {/* Action feedback */}
      {recentAction && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`rounded-2xl p-4 mb-4 flex items-center gap-3 ${
            recentAction === 'sos' ? 'bg-destructive/15 border border-destructive/40' : 'bg-primary/10 border border-primary/30'
          }`}
        >
          {recentAction === 'sos' ? (
            <AlertTriangle size={18} className="text-destructive" />
          ) : (
            <CheckCircle size={18} className="text-primary" />
          )}
          <p className="text-sm font-medium text-foreground">
            {recentAction === 'sos' ? 'SOS sent! Your parent has been alerted.' : 'Check-in sent! Parent notified you\'re safe.'}
          </p>
        </motion.div>
      )}

      {/* SOS Button */}
      <div className="flex flex-col items-center gap-6 mt-4">
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-4">Tap if you need help immediately</p>
          <motion.button
            onClick={sendSOS}
            disabled={sosLoading || !family?.parent_id}
            whileTap={{ scale: 0.95 }}
            className="w-36 h-36 rounded-full bg-destructive/15 border-2 border-destructive/60 flex flex-col items-center justify-center gap-2 hover:bg-destructive/25 transition-all coral-glow pulse-ring disabled:opacity-50"
          >
            {sosLoading ? (
              <Loader size={28} className="text-destructive animate-spin" />
            ) : (
              <AlertTriangle size={28} className="text-destructive" />
            )}
            <span className="text-destructive font-bold text-base tracking-wide">SOS</span>
          </motion.button>
        </div>

        {/* Check In Button */}
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-4">Tap to let your parent know you're safe</p>
          <motion.button
            onClick={sendCheckIn}
            disabled={checkinLoading || !family?.parent_id}
            whileTap={{ scale: 0.95 }}
            className="w-full max-w-xs py-4 rounded-2xl bg-primary/10 border border-primary/40 flex items-center justify-center gap-3 hover:bg-primary/20 transition-all teal-glow disabled:opacity-50"
          >
            {checkinLoading ? (
              <Loader size={18} className="text-primary animate-spin" />
            ) : (
              <CheckCircle size={18} className="text-primary" />
            )}
            <span className="text-primary font-semibold text-base">I'm Safe — Check In</span>
          </motion.button>
        </div>
      </div>
    </div>
  );
}