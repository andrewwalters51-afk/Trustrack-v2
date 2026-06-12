import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { AlertTriangle, CheckCircle, MapPin, Shield, Loader, RefreshCw, ChevronDown, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import BottomNav from '@/components/BottomNav';
import NotificationManager from '@/components/NotificationManager';
import LocationCheckBanner from '@/components/LocationCheckBanner';

// Standalone test page — simulates the young adult view using a real family record.
// Access at /test-child. No auth switch needed.

export default function TestChildView() {
  const [families, setFamilies] = useState([]);
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [mockUser, setMockUser] = useState({ id: 'test-child-001', full_name: 'Test Child', email: 'child@test.com' });
  const [sharing, setSharing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [sosLoading, setSosLoading] = useState(false);
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [recentAction, setRecentAction] = useState(null);
  const [locationError, setLocationError] = useState('');
  const [log, setLog] = useState([]);
  const [showFamilySelector, setShowFamilySelector] = useState(false);
  const [locationCheckBanner, setLocationCheckBanner] = useState(null);

  const intervalRef = useRef(null);

  const handleDismissLocationCheck = async () => {
    if (!locationCheckBanner) return;
    await base44.entities.Notification.update(locationCheckBanner.id, { read: true });
    setLocationCheckBanner(null);
  };

  const addLog = (msg, type = 'info') => {
    setLog((prev) => [{ msg, type, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 10));
  };



  useEffect(() => {
    base44.auth.me().then(user => setCurrentUser(user)).catch(() => {});
  }, []);

  useEffect(() => {
    base44.entities.Family.list().then((data) => {
      setFamilies(data);
      if (data.length > 0) {
        setSelectedFamily(data[0]);
        // Use first young adult from members array, fall back to legacy field
        const firstYA = data[0].members?.find(m => m.role === 'young_adult');
        const firstName = (firstYA?.name || data[0].young_adult_name)?.split(' ')[0] || '';
        if (firstName) setMockUser(u => ({ ...u, full_name: firstName }));
      }
    });
  }, []);



  const getLocation = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {reject(new Error('No geolocation'));return;}
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
  });

  const shareLocation = async () => {
    if (!selectedFamily?.id) return;
    try {
      const pos = await getLocation();
      const { latitude, longitude, accuracy } = pos.coords;
      const update = await base44.entities.LocationUpdate.create({
        family_id: selectedFamily.id,
        user_id: currentUser?.id || selectedFamily.young_adult_id || mockUser.id,
        latitude,
        longitude,
        accuracy
      });
      setLastUpdate(update);
      setLocationError('');
      addLog(`📍 Location shared: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`, 'success');
    } catch (e) {
      setLocationError('Location access denied or unavailable.');
      addLog('❌ Location failed: ' + e.message, 'error');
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
    addLog('⏸ Location sharing paused');
  };

  useEffect(() => () => clearInterval(intervalRef.current), []);

  const sendSOS = async () => {
    if (!selectedFamily) return;
    setSosLoading(true);
    let lat, lng;
    try {const pos = await getLocation();lat = pos.coords.latitude;lng = pos.coords.longitude;} catch (e) {}
    const senderId = currentUser?.id || selectedFamily.young_adult_id || mockUser.id;
    const senderName = currentUser?.full_name || currentUser?.display_name || mockUser.full_name;
    await base44.entities.SafetyEvent.create({
      family_id: selectedFamily.id,
      sender_id: senderId,
      sender_name: senderName,
      type: 'sos',
      latitude: lat,
      longitude: lng,
      message: 'NEEDS HELP'
    });
    
    // Create SOS notifications for all parents (members array + fallback to parent_id)
    const parentMembers = selectedFamily.members?.filter(m => m.role === 'parent') || [];
    const allParentIds = new Set(parentMembers.map(p => p.id));
    if (selectedFamily.parent_id && !allParentIds.has(selectedFamily.parent_id)) {
      allParentIds.add(selectedFamily.parent_id);
    }
    const parentIds = Array.from(allParentIds);
    console.log('📩 Creating SOS notifications for parents:', parentIds);
    console.log('📝 Family data:', { 
      members: selectedFamily.members, 
      parent_id: selectedFamily.parent_id,
      young_adult_id: selectedFamily.young_adult_id
    });
    if (parentIds.length > 0) {
      for (const parentId of parentIds) {
        const payload = {
          family_id: selectedFamily.id,
          recipient_id: parentId,
          type: 'sos',
          title: 'SOS Alert',
          message: `${senderName} needs help`,
          related_id: senderId,
          sender_name: senderName,
          read: false
        };
        const created = await base44.entities.Notification.create(payload);
        console.log('✅ [SOS] Notification created:', { id: created.id, recipient_id: created.recipient_id, type: created.type, read: created.read });
      }
      
      // Verify creation
      const createdNotifications = await base44.entities.Notification.filter(
        { family_id: selectedFamily.id, type: 'sos' },
        '-created_date',
        10
      );
      console.log('📋 [SOS] Recently created SOS notifications:', createdNotifications.map(n => ({
        id: n.id,
        recipient_id: n.recipient_id,
        read: n.read,
        created_date: n.created_date
      })));
    } else {
      console.log('⚠️ [SOS] No parent members found in family');
    }
    
    addLog('🚨 SOS sent to parent', 'sos');
    setRecentAction('sos');
    setTimeout(() => setRecentAction(null), 4000);
    setSosLoading(false);
  };

  const sendCheckIn = async () => {
    if (!selectedFamily) return;
    setCheckinLoading(true);
    let lat, lng;
    try {const pos = await getLocation();lat = pos.coords.latitude;lng = pos.coords.longitude;} catch (e) {}
    const senderId = currentUser?.id || selectedFamily.young_adult_id || mockUser.id;
    const senderName = currentUser?.full_name || currentUser?.display_name || mockUser.full_name;
    
    console.log('📍 [CheckIn] Starting check-in flow');
    console.log('📝 [CheckIn] Sender info:', { senderId, senderName });
    console.log('👨‍👩‍👧‍👦 [CheckIn] Family data:', { 
      familyId: selectedFamily.id,
      members: selectedFamily.members,
      parent_id: selectedFamily.parent_id
    });
    
    await base44.entities.SafetyEvent.create({
      family_id: selectedFamily.id,
      sender_id: senderId,
      sender_name: senderName,
      type: 'checkin',
      latitude: lat,
      longitude: lng,
      message: "I'm safe"
    });
    console.log('✅ [CheckIn] SafetyEvent created');
    
    // Create notifications for all parents (members array + fallback to parent_id)
    const parentMembers = selectedFamily.members?.filter(m => m.role === 'parent') || [];
    const allParentIds = new Set(parentMembers.map(p => p.id));
    if (selectedFamily.parent_id && !allParentIds.has(selectedFamily.parent_id)) {
      allParentIds.add(selectedFamily.parent_id);
    }
    const parentIds = Array.from(allParentIds);
    console.log('📩 [CheckIn] Creating checkin notifications for parents:', parentIds);
    
    if (parentIds.length > 0) {
      for (const parentId of parentIds) {
        const payload = {
          family_id: selectedFamily.id,
          recipient_id: parentId,
          type: 'checkin',
          title: 'Check-in received',
          message: `${senderName} is safe`,
          related_id: senderId,
          sender_name: senderName,
          read: false
        };
        const created = await base44.entities.Notification.create(payload);
        console.log('✅ [CheckIn] Notification created:', { id: created.id, recipient_id: created.recipient_id, type: created.type, read: created.read });
      }
      
      // Verify creation immediately
      const createdNotifications = await base44.entities.Notification.filter(
        { family_id: selectedFamily.id, type: 'checkin' },
        '-created_date',
        5
      );
      console.log('📋 [CheckIn] Verifying created notifications:', createdNotifications.map(n => ({
        id: n.id,
        recipient_id: n.recipient_id,
        read: n.read,
        created_date: n.created_date
      })));
      
      addLog(`✅ Check-in sent! Notified ${parentIds.length} parent(s)`, 'success');
    } else {
      console.log('⚠️ [CheckIn] No parent members found in family');
      addLog('⚠️ No parents found to notify', 'error');
    }
    
    setRecentAction('checkin');
    setTimeout(() => setRecentAction(null), 4000);
    setCheckinLoading(false);
  };

  return (
    <div 
      className="min-h-screen bg-background px-5 pb-24 max-w-md mx-auto relative"
      style={{ paddingTop: 'calc(40px + env(safe-area-inset-top))' }}
    >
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

      {/* Dev banner */}
      



      {/* Family selector */}
      <div className="bg-card border border-border rounded-2xl p-4 mb-6">
        <p className="text-xs text-muted-foreground font-medium tracking-wider mb-2 uppercase">Family Group Name</p>
        {families.length === 0 ? (
          <p className="text-muted-foreground text-sm">No families found — create one first.</p>
        ) : (
          <button
            onClick={() => setShowFamilySelector(true)}
            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-sm text-foreground flex items-center justify-between hover:bg-accent/50 transition-colors select-none"
          >
            <span className="truncate">
              {selectedFamily?.name || 'Select a family'}
            </span>
            <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 ml-2" />
          </button>
        )}
      </div>

      {/* Family selector modal */}
      <AnimatePresence>
        {showFamilySelector && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFamilySelector(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
            />
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 bg-card border-t border-border rounded-t-3xl z-[61] max-h-[70vh] overflow-hidden"
            >
              <div className="flex items-center justify-between p-4 border-b border-border">
                <p className="font-semibold text-foreground">Select Family</p>
                <button
                  onClick={() => setShowFamilySelector(false)}
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-accent/50 transition-colors select-none"
                >
                  <X size={18} className="text-muted-foreground" />
                </button>
              </div>
              <div className="overflow-y-auto max-h-[50vh] p-4 space-y-2">
                {families.map((f) => {
                  const firstYA = f.members?.find(m => m.role === 'young_adult');
                  const yaName = (firstYA?.name || f.young_adult_name)?.split(' ')[0] || '';
                  return (
                    <button
                      key={f.id}
                      onClick={() => {
                        setSelectedFamily(f);
                        if (yaName) setMockUser(u => ({ ...u, full_name: yaName }));
                        setShowFamilySelector(false);
                      }}
                      className={`w-full p-4 rounded-xl border text-left transition-all select-none ${
                        selectedFamily?.id === f.id
                          ? 'bg-primary/10 border-primary/40'
                          : 'bg-input border-border hover:bg-accent/50'
                      }`}
                    >
                      <p className="font-medium text-sm text-foreground">{f.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Parent: {f.parent_name || f.parent_id}
                        {yaName && ` · Young Adult: ${yaName}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mock child name */}
      <div className="mb-6 text-center">
        <h2 className="text-3xl font-bold text-foreground">Hi {(currentUser?.display_name || currentUser?.full_name || mockUser.full_name || 'there').split(' ')[0]}</h2>
      </div>

      {/* Sharing status card */}
      <div className="bg-card border border-border rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-3 h-3 rounded-full ${sharing ? 'bg-primary animate-pulse' : 'bg-muted-foreground'}`} />
          <span className="font-semibold text-sm text-foreground">
            {sharing ? 'Location sharing active' : 'Location sharing off'}
          </span>
        </div>
        {locationError &&
        <p className="text-destructive text-xs mb-3 bg-destructive/10 rounded-lg px-3 py-2">{locationError}</p>
        }
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Shield size={13} />
          <span>Sends real location data to the selected family</span>
        </div>
        {lastUpdate &&
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
            <MapPin size={13} />
            <span>Last: {lastUpdate.latitude?.toFixed(4)}, {lastUpdate.longitude?.toFixed(4)}</span>
          </div>
        }
        <div className="mt-4 flex gap-2">
          {sharing ?
          <button onClick={stopSharing} className="text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-3 py-1.5 transition-colors select-none">
              Pause Sharing
            </button> :

          <button onClick={startSharing} disabled={!selectedFamily} className="text-xs text-primary border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/10 transition-colors disabled:opacity-40 select-none">
              Start Sharing
            </button>
          }
          <button onClick={shareLocation} disabled={!selectedFamily} className="text-xs text-muted-foreground border border-border rounded-lg px-3 py-1.5 hover:text-foreground transition-colors disabled:opacity-40 flex items-center gap-1 select-none">
            <RefreshCw size={11} /> Once
          </button>
        </div>
      </div>

      {/* Action feedback */}
      {recentAction &&
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`rounded-2xl p-4 mb-4 flex items-center gap-3 ${
        recentAction === 'sos' ? 'bg-destructive/15 border border-destructive/40' : 'bg-primary/10 border border-primary/30'}`
        }>
        
          {recentAction === 'sos' ?
        <AlertTriangle size={18} className="text-destructive" /> :
        <CheckCircle size={18} className="text-primary" />
        }
          <p className="text-sm font-medium text-foreground">
            {recentAction === 'sos' ? 'SOS sent! Parent dashboard should show alert.' : "Check-in sent! Parent notified."}
          </p>
        </motion.div>
      }

      {/* Buttons */}
      <div className="flex flex-col items-center gap-6 mb-8">
        <div className="text-center">
          <p className="text-xs text-muted-foreground mb-4 hidden">Triggers SOS on parent's dashboard</p>
          <motion.button
            onClick={sendSOS}
            disabled={sosLoading || !selectedFamily}
            whileTap={{ scale: 0.95 }}
            className="w-36 h-36 rounded-full bg-destructive/15 border-2 border-destructive/60 flex flex-col items-center justify-center gap-2 hover:bg-destructive/25 transition-all coral-glow pulse-ring disabled:opacity-50 select-none">
            
            {sosLoading ? <Loader size={28} className="text-destructive animate-spin" /> : <AlertTriangle size={28} className="text-destructive" />}
            <span className="text-destructive font-bold text-base tracking-wide">SOS</span>
          </motion.button>
        </div>

        <div className="text-center w-full">
          <p className="text-xs text-muted-foreground mb-4 hidden">Sends check-in to parent</p>
          <motion.button
            onClick={sendCheckIn}
            disabled={checkinLoading || !selectedFamily}
            whileTap={{ scale: 0.95 }}
            className="w-full max-w-xs py-4 rounded-2xl bg-primary/10 border border-primary/40 flex items-center justify-center gap-3 hover:bg-primary/20 transition-all teal-glow disabled:opacity-50 select-none">
            
            {checkinLoading ? <Loader size={18} className="text-primary animate-spin" /> : <CheckCircle size={18} className="text-primary" />}
            <span className="text-primary font-semibold text-base">I'm Safe — Check In</span>
          </motion.button>
        </div>
      </div>

      {/* Event log */}
      {log.length > 0 &&
      <div className="bg-card border border-border rounded-2xl p-4">
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Event Log</p>
          <div className="space-y-1.5">
            {log.map((entry, i) =>
          <div key={i} className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground/50 font-mono w-14 flex-shrink-0">{entry.time}</span>
                <span className={entry.type === 'error' ? 'text-destructive' : entry.type === 'sos' ? 'text-destructive' : 'text-foreground/80'}>
                  {entry.msg}
                </span>
              </div>
          )}
          </div>
        </div>
      }
      <BottomNav role="young_adult" />
    </div>
  );
}