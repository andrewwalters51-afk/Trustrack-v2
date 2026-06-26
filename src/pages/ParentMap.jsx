import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import MapView from '@/components/MapView';
import { Eye, EyeOff, User, MapPin, Clock, X, Bell, ExternalLink, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Timestamp from '@/components/Timestamp';


export default function ParentMap({ currentUser }) {
  const { family } = useFamily();
  const [checkins, setCheckins] = useState([]);
  const [loadingCheckins, setLoadingCheckins] = useState(true);
  const [liveLocation, setLiveLocation] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [checking, setChecking] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [sosBanner, setSosBanner] = useState(null);

  // All young adult members
  const youngAdults = family?.members?.filter((m) => m.role === 'young_adult') || (
  family?.young_adult_id ? [{ id: family.young_adult_id, name: family.young_adult_name, role: 'young_adult' }] : []);

  useEffect(() => {
    if (!family?.id) return;
    loadCheckins();
  }, [family?.id]);

  useEffect(() => {
    if (youngAdults.length > 0 && !selectedMember) {
      setSelectedMember(youngAdults[0]);
    }
  }, [youngAdults.length]);

  // Listen for SOS events
  useEffect(() => {
    if (!family?.id) return;
    const unsub = base44.entities.SafetyEvent.subscribe((event) => {
      if (event.type === 'create' && event.data.type === 'sos') {
        setSosBanner(event.data);
      }
    });
    return unsub;
  }, [family?.id]);

  // Load existing unacknowledged SOS on mount
  useEffect(() => {
    if (!family?.id) return;
    base44.entities.SafetyEvent.filter(
      { family_id: family.id, type: 'sos', acknowledged: false },
      '-created_date',
      1
    ).then((res) => {
      if (res.length > 0) setSosBanner(res[0]);
    });
  }, [family?.id]);

  const handleSosDismiss = async () => {
    if (!sosBanner) return;
    await base44.entities.SafetyEvent.update(sosBanner.id, { acknowledged: true });
    setSosBanner(null);
  };

  const loadCheckins = async () => {
    setLoadingCheckins(true);
    const data = await base44.entities.LocationCheck.filter(
      { family_id: family.id },
      '-created_date',
      3
    );
    setCheckins(data);
    setLoadingCheckins(false);
  };

  const handleCheckNow = async () => {
    if (!selectedMember || checking) return;
    setChecking(true);

    console.log('📍 [ParentMap CheckNow] Starting location check');
    console.log('👤 [ParentMap CheckNow] Parent User ID:', currentUser.id);
    console.log('👤 [ParentMap CheckNow] Parent Name:', currentUser.full_name || currentUser.email);
    console.log('👤 [ParentMap CheckNow] Selected young adult ID:', selectedMember.id);
    console.log('👤 [ParentMap CheckNow] Selected young adult name:', selectedMember.name);
    console.log('👨‍👩‍👧‍👦 [ParentMap CheckNow] Family:', { id: family.id, name: family.name, young_adult_id: family.young_adult_id });

    const updates = await base44.entities.LocationUpdate.filter(
      { family_id: family.id },
      '-created_date',
      1
    );
    const loc = updates[0] || null;
    setLiveLocation(loc);
    console.log('📍 [ParentMap CheckNow] Latest location:', loc);

    await base44.entities.LocationCheck.create({
      family_id: family.id,
      parent_id: currentUser.id,
      parent_name: currentUser.full_name || currentUser.email,
      young_adult_id: selectedMember.id,
      latitude: loc?.latitude,
      longitude: loc?.longitude
    });
    console.log('✅ [ParentMap CheckNow] LocationCheck created');

    // Create notification ONLY for the selected young adult
    // Do NOT use family.young_adult_id as it may be corrupted/incorrect
    const youngAdultIds = [selectedMember.id];
    console.log('📩 [ParentMap CheckNow] Notifying young adult:', {
      youngAdultId: selectedMember.id,
      youngAdultName: selectedMember.name,
      parentUserId: currentUser.id,
      parentUserName: currentUser.full_name || currentUser.email
    });

    const notificationPromises = youngAdultIds.map(async (yaId) => {
      const notificationPayload = {
        family_id: family.id,
        recipient_id: yaId,
        sender_id: currentUser.id,
        type: 'location_checked',
        title: 'Location checked',
        message: `${currentUser.full_name || currentUser.email} checked your location`,
        related_id: currentUser.id,
        sender_name: currentUser.full_name || currentUser.email,
        read: false
      };
      console.log('📝 [ParentMap CheckNow] Creating notification with payload:', JSON.stringify(notificationPayload, null, 2));
      const notification = await base44.entities.Notification.create(notificationPayload);
      console.log('✅ [ParentMap CheckNow] Notification created:', {
        id: notification.id,
        recipient_id: notification.recipient_id,
        sender_id: notification.sender_id,
        type: notification.type,
        read: notification.read
      });
      return notification;
    });

    await Promise.all(notificationPromises);

    setShowMap(true);
    setIsTracking(true);
    setChecking(false);
    loadCheckins();

    // Auto-hide map after 5 minutes
    setTimeout(() => {
      setShowMap(false);
      setIsTracking(false);
    }, 5 * 60 * 1000);
  };

  const handleStopTracking = async () => {
    setShowMap(false);
    setIsTracking(false);

    // Notify the selected young adult that tracking has ended
    await base44.entities.Notification.create({
      family_id: family.id,
      recipient_id: selectedMember.id,
      type: 'location_checked',
      title: 'Tracking ended',
      message: "You're no longer being tracked",
      sender_id: currentUser.id,
      sender_name: currentUser.full_name || currentUser.email,
      related_id: currentUser.id,
      read: false
    });
  };

  const handleOpenInMaps = () => {
    if (!liveLocation) return;
    const { latitude, longitude } = liveLocation;
    // Use geo: URI scheme for mobile devices
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);

    if (isIOS) {
      window.open(`http://maps.apple.com/?ll=${latitude},${longitude}`);
    } else if (isAndroid) {
      window.open(`geo:${latitude},${longitude}`);
    } else {
      // Desktop fallback - Google Maps
      window.open(`https://www.google.com/maps?q=${latitude},${longitude}`);
    }
  };

  const hasYoungAdult = youngAdults.length > 0;

  if (!hasYoungAdult) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6 pb-24">
        <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
          <User size={28} className="text-muted-foreground" />
        </div>
        <p className="text-foreground font-semibold text-center">Waiting for young adult to join</p>
        <p className="text-muted-foreground text-sm text-center mt-2">
          Share your invite code from Settings so young adults can join
        </p>
      </div>);

  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 pb-24 relative" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {/* SOS Alert Overlay */}
      <AnimatePresence>
        {sosBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center px-4">
            
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="w-full max-w-md bg-card/95 rounded-2xl border-2 border-destructive/50 p-5 shadow-2xl">
              
              {/* SOS Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-14 h-14 rounded-full bg-destructive/20 border-2 border-destructive flex items-center justify-center flex-shrink-0 coral-glow pulse-ring">
                  <AlertTriangle size={28} className="text-destructive" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-destructive font-bold text-xl">SOS ALERT</p>
                  <p className="text-foreground/80 text-sm truncate">{sosBanner.sender_name || 'Your child'} needs help</p>
                </div>
              </div>

              {/* Map */}
              {sosBanner.latitude ? (
                <div className="rounded-xl overflow-hidden border border-destructive/40 mb-4" style={{ height: 250 }}>
                  <MapView
                    latitude={sosBanner.latitude}
                    longitude={sosBanner.longitude}
                    name={sosBanner.sender_name}
                    timestamp={sosBanner.created_date} />
                </div>
              ) : (
                <div className="flex items-center justify-center h-32 mb-4 rounded-xl bg-muted/20 border border-border">
                  <p className="text-muted-foreground text-sm">Location not available</p>
                </div>
              )}

              {/* Timestamp */}
              {sosBanner.created_date &&
                <p className="text-muted-foreground text-xs text-center mb-4 flex items-center justify-center gap-1">
                  <Clock size={11} />
                  <Timestamp utcTimestamp={sosBanner.created_date} label="SOS Event" />
                </p>
              }

              {/* Buttons */}
              <div className="flex gap-3">
                {sosBanner.latitude && (
                  <button
                    onClick={() => {
                      const { latitude, longitude } = sosBanner;
                      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
                      const isAndroid = /Android/.test(navigator.userAgent);
                      if (isIOS) window.open(`http://maps.apple.com/?ll=${latitude},${longitude}`);
                      else if (isAndroid) window.open(`geo:${latitude},${longitude}`);
                      else window.open(`https://www.google.com/maps?q=${latitude},${longitude}`);
                    }}
                    className="flex-1 py-3 rounded-xl bg-destructive/15 border-2 border-destructive/50 text-destructive font-semibold flex items-center justify-center gap-2 hover:bg-destructive/25 transition-all">
                    
                    <ExternalLink size={16} />
                    Open in Maps
                  </button>
                )}
                <button
                  onClick={handleSosDismiss}
                  className="flex-1 py-3 rounded-xl gradient-btn font-semibold">
                  
                  Acknowledge
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Centered Check Now button */}
      <div className="flex flex-col items-center pt-[10vh]">
        {isTracking ? (
          <motion.button
            onClick={handleStopTracking}
            whileTap={{ scale: 0.95 }}
            className="w-48 h-48 rounded-full flex flex-col items-center justify-center gap-3 hover:opacity-90 transition-all mb-6"
            style={{
              background: 'linear-gradient(135deg, #ff8c00, #e91e8c)',
              border: 'none',
              color: '#ffffff',
              fontWeight: 600,
              borderRadius: '9999px'
            }}>
            <EyeOff size={42} className="text-white" />
            <span className="text-white font-bold tracking-wide text-base">
              Stop Tracking
            </span>
          </motion.button>
        ) : (
          <motion.button
            onClick={handleCheckNow}
            disabled={checking}
            whileTap={{ scale: 0.95 }}
            className="w-48 h-48 rounded-full gradient-btn flex flex-col items-center justify-center gap-3 hover:opacity-90 transition-all disabled:opacity-50 mb-6">
            
            <Eye size={42} className={`text-white ${checking ? 'animate-pulse' : ''}`} />
            <span className="text-white font-bold tracking-wide text-base">
              {checking ? 'Checking...' : 'Check Location Now'}
            </span>
          </motion.button>
        )}

        {/* Selected member pill */}
        {youngAdults.length > 1 &&
        <div className="flex gap-2 mb-4">
            {youngAdults.map((m) =>
          <button
            key={m.id}
            onClick={() => setSelectedMember(m)}
            className={`px-8 py-3 rounded-full text-sm font-medium transition-all ${
            selectedMember?.id === m.id ?
            'bg-primary/20 border border-primary/40 text-primary' :
            'bg-card/65 border border-border text-muted-foreground hover:text-foreground'}`
            }>
            
                {m.name}
              </button>
          )}
          </div>
        }
      </div>

      {/* Live map overlay */}
      <AnimatePresence>
        {showMap && liveLocation &&
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="w-full max-w-md rounded-2xl overflow-hidden border border-primary/40 relative mb-6"
          style={{ height: 200 }}>
          
            <MapView
            latitude={liveLocation?.latitude}
            longitude={liveLocation?.longitude}
            name={selectedMember?.name || family?.young_adult_name}
            timestamp={liveLocation?.created_date} />
          
            <button
            onClick={() => setShowMap(false)}
            className="absolute top-2 right-2 z-50 w-7 h-7 rounded-full bg-card/90 backdrop-blur border border-border flex items-center justify-center text-muted-foreground hover:text-foreground">
            
              <X size={13} />
            </button>
          </motion.div>
        }
      </AnimatePresence>

      {/* Open in Maps button */}
      <AnimatePresence>
        {showMap && liveLocation &&
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="flex justify-center mb-6">
          
            <button
            onClick={handleOpenInMaps}
            className="w-14 h-14 rounded-full bg-destructive/15 border-2 border-destructive/60 flex items-center justify-center text-destructive hover:bg-destructive/25 transition-all coral-glow pulse-ring">
            
              <ExternalLink size={20} />
            </button>
          </motion.div>
        }
      </AnimatePresence>


    </div>);

}