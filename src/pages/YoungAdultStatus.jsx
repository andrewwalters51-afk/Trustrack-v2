import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import { AlertTriangle, CheckCircle, MapPin, Shield, Loader, Eye, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationManager from '@/components/NotificationManager';
import LocationCheckBanner from '@/components/LocationCheckBanner';

export default function YoungAdultStatus({ currentUser }) {
  const { family } = useFamily();
  const [sharing, setSharing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [sosLoading, setSosLoading] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [recentAction, setRecentAction] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [locationCheckBanner, setLocationCheckBanner] = useState(null);

  const intervalRef = useRef(null);

  const handleDismissLocationCheck = async () => {
    if (!locationCheckBanner) return;
    await base44.entities.Notification.update(locationCheckBanner.id, { read: true });
    setLocationCheckBanner(null);
  };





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
    setRecentAction('sos');
    let lat, lng;
    try {
      const pos = await getAndUploadLocation();
      lat = pos.coords.latitude; lng = pos.coords.longitude;
    } catch (e) {}
    try {
    await base44.entities.SafetyEvent.create({
      family_id: family.id,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name || currentUser.email,
      sender_role: 'young_adult',
      type: 'sos',
      latitude: lat,
      longitude: lng,
      message: 'NEEDS HELP',
    });
    
    // Create SOS notifications for all parents (members array + fallback to parent_id)
    const parentMembers = family.members?.filter(m => m.role === 'parent') || [];
    const allParentIds = new Set(parentMembers.map(p => p.id));
    if (family.parent_id && !allParentIds.has(family.parent_id)) {
      allParentIds.add(family.parent_id);
    }
    const parentIds = Array.from(allParentIds);
    console.log('📩 [SOS] Creating SOS notifications for parents:', parentIds);
    console.log('📝 [SOS] Family data:', { 
      members: family.members, 
      parent_id: family.parent_id,
      young_adult_id: family.young_adult_id
    });
    if (parentIds.length > 0) {
      for (const parentId of parentIds) {
        const payload = {
          family_id: family.id,
          recipient_id: parentId,
          type: 'sos',
          title: 'SOS Alert',
          message: `${currentUser.full_name || currentUser.email} needs help`,
          related_id: currentUser.id,
          sender_name: currentUser.full_name || currentUser.email,
          read: false
        };
        const created = await base44.entities.Notification.create(payload);
        console.log('✅ [SOS] Notification created:', { id: created.id, recipient_id: created.recipient_id, type: created.type, read: created.read });
      }
      
      // Verify creation
      const createdNotifications = await base44.entities.Notification.filter(
        { family_id: family.id, type: 'sos' },
        '-created_date',
        10
      );
      console.log('📋 [SOS] Recently created SOS notifications:', createdNotifications.map(n => ({
        id: n.id,
        recipient_id: n.recipient_id,
        read: n.read,
        created_date: n.created_date
      })));
    }
    
    setTimeout(() => setRecentAction(null), 4000);
    } catch (err) {
      setRecentAction('sos_error');
      setTimeout(() => setRecentAction(null), 4000);
    }
    setSosLoading(false);
  };

  const sendCheckIn = async () => {
    setCheckinLoading(true);
    setRecentAction('checkin');
    let lat, lng;
    try {
      const pos = await getAndUploadLocation();
      lat = pos.coords.latitude; lng = pos.coords.longitude;
    } catch (e) {}
    try {
    console.log('📍 [CheckIn] Starting check-in flow');
    console.log('📝 [CheckIn] Sender info:', { 
      senderId: currentUser.id, 
      senderName: currentUser.full_name || currentUser.email 
    });
    console.log('👨‍👩‍👧‍👦 [CheckIn] Family data:', { 
      familyId: family.id,
      members: family.members,
      parent_id: family.parent_id
    });
    
    await base44.entities.SafetyEvent.create({
      family_id: family.id,
      sender_id: currentUser.id,
      sender_name: currentUser.full_name || currentUser.email,
      sender_role: 'young_adult',
      type: 'checkin',
      latitude: lat,
      longitude: lng,
      message: "I'm safe",
    });
    console.log('✅ [CheckIn] SafetyEvent created');
    
    // Create notifications for all parents (members array + fallback to parent_id)
    const parentMembers = family.members?.filter(m => m.role === 'parent') || [];
    const allParentIds = new Set(parentMembers.map(p => p.id));
    if (family.parent_id && !allParentIds.has(family.parent_id)) {
      allParentIds.add(family.parent_id);
    }
    const parentIds = Array.from(allParentIds);
    console.log('📩 [CheckIn] Creating checkin notifications for parents:', parentIds);
    
    if (parentIds.length > 0) {
      for (const parentId of parentIds) {
        const payload = {
          family_id: family.id,
          recipient_id: parentId,
          type: 'checkin',
          title: 'Check-in received',
          message: `${currentUser.full_name || currentUser.email} is safe`,
          related_id: currentUser.id,
          sender_name: currentUser.full_name || currentUser.email,
          read: false
        };
        const created = await base44.entities.Notification.create(payload);
        console.log('✅ [CheckIn] Notification created:', { id: created.id, recipient_id: created.recipient_id, type: created.type, read: created.read });
      }
      
      // Verify creation immediately
      const createdNotifications = await base44.entities.Notification.filter(
        { family_id: family.id, type: 'checkin' },
        '-created_date',
        5
      );
      console.log('📋 [CheckIn] Verifying created notifications:', createdNotifications.map(n => ({
        id: n.id,
        recipient_id: n.recipient_id,
        read: n.read,
        created_date: n.created_date
      })));
    } else {
      console.log('⚠️ [CheckIn] No parent members found in family');
    }
    
    setTimeout(() => setRecentAction(null), 4000);
    } catch (err) {
      setRecentAction('checkin_error');
      setTimeout(() => setRecentAction(null), 4000);
    }
    setCheckinLoading(false);
  };

  const lastSeen = lastUpdate?.created_date ? new Date(lastUpdate.created_date) : null;

  return (
    <div className="min-h-screen flex flex-col px-5 relative" style={{ paddingTop: 'calc(48px + env(safe-area-inset-top))', paddingBottom: 'calc(112px + env(safe-area-inset-bottom))' }}>
      {/* Notification subscriptions */}
      <NotificationManager
        currentUser={currentUser}
        role="young_adult"
        onSosBanner={() => {}}
        onCheckinBanner={() => {}}
        onLocationCheckBanner={setLocationCheckBanner}
      />

      {/* Location check banner */}
      <AnimatePresence>
        {locationCheckBanner && (
          <LocationCheckBanner notification={locationCheckBanner} onDismiss={handleDismissLocationCheck} />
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
      <div className="bg-card/65 border border-border rounded-2xl p-5 mb-6">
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
            recentAction.includes('error') || recentAction === 'sos' ? 'bg-destructive/15 border border-destructive/40' : 'bg-primary/10 border border-primary/30'
          }`}
        >
          {recentAction.includes('error') || recentAction === 'sos' ? (
            <AlertTriangle size={18} className="text-destructive" />
          ) : (
            <CheckCircle size={18} className="text-primary" />
          )}
          <p className="text-sm font-medium text-foreground">
            {recentAction === 'sos_error' ? 'SOS failed to send. Please try again.' : recentAction === 'checkin_error' ? 'Check-in failed. Please try again.' : recentAction === 'sos' ? 'SOS sent! Your parent has been alerted.' : "Check-in sent! Parent notified you're safe."}
          </p>
        </motion.div>
      )}

      {/* SOS Button */}
      <div className="flex flex-col items-center gap-6 mt-4">
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-4">Tap if you need help immediately</p>
          <motion.button
            onClick={sendSOS}
            disabled={sosLoading || (!family?.parent_id && !(family?.members?.some(m => m.role === 'parent')))}
            whileTap={{ scale: 0.95 }}
            className="w-36 h-36 rounded-full bg-destructive/15 border-2 border-destructive/60 flex flex-col items-center justify-center gap-2 hover:bg-destructive/25 transition-all coral-glow pulse-ring disabled:opacity-50"
          >
            {sosLoading && !recentAction ? (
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
            disabled={checkinLoading || (!family?.parent_id && !(family?.members?.some(m => m.role === 'parent')))}
            whileTap={{ scale: 0.95 }}
            className="w-full max-w-xs py-4 rounded-2xl bg-primary/10 border border-primary/40 flex items-center justify-center gap-3 hover:bg-primary/20 transition-all teal-glow disabled:opacity-50"
          >
            {checkinLoading && !recentAction ? (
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