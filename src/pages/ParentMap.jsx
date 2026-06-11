import React, { useState, useEffect, useCallback, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import MapView from '@/components/MapView';
import { RefreshCw, Eye, User, Wifi, WifiOff } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ParentMap({ currentUser }) {
  const { family } = useFamily();
  const [lastLocation, setLastLocation] = useState(null);
  const [checking, setChecking] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const intervalRef = useRef(null);

  const fetchLatestLocation = async (silent = false) => {
    if (!family?.young_adult_id) return;
    const updates = await base44.entities.LocationUpdate.filter(
      { family_id: family.id },
      '-created_date',
      1
    );
    if (updates.length > 0) setLastLocation(updates[0]);
  };

  const handleCheckLocation = async () => {
    if (!family?.young_adult_id || checking) return;
    setChecking(true);
    await fetchLatestLocation(true);
    // Record the check — this triggers notification for young adult
    await base44.entities.LocationCheck.create({
      family_id: family.id,
      parent_id: currentUser.id,
      parent_name: currentUser.full_name || currentUser.email,
      young_adult_id: family.young_adult_id,
      latitude: lastLocation?.latitude,
      longitude: lastLocation?.longitude,
    });
    // Create notification for young adult
    await base44.entities.Notification.create({
      family_id: family.id,
      recipient_id: family.young_adult_id,
      type: 'location_checked',
      title: 'Location Checked',
      message: `${currentUser.full_name || 'Your parent'} just checked your location.`,
      read: false,
    });
    setChecking(false);
  };

  useEffect(() => {
    fetchLatestLocation(true);
  }, [family?.id]);

  useEffect(() => {
    if (autoRefresh && family?.young_adult_id) {
      intervalRef.current = setInterval(() => fetchLatestLocation(true), 30000);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoRefresh, family?.id]);

  const hasYoungAdult = !!family?.young_adult_id;
  const lastSeen = lastLocation?.created_date ? new Date(lastLocation.created_date) : null;
  const minutesAgo = lastSeen ? Math.floor((Date.now() - lastSeen.getTime()) / 60000) : null;
  const isRecent = minutesAgo !== null && minutesAgo < 5;

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="px-5 pt-12 pb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-heading text-foreground">Live Location</h1>
          {hasYoungAdult && (
            <div className="flex items-center gap-2 mt-1">
              <div className={`w-2 h-2 rounded-full ${isRecent ? 'bg-primary' : 'bg-muted-foreground'}`} />
              <p className="text-xs text-muted-foreground">
                {isRecent ? 'Updated recently' : minutesAgo !== null ? `${minutesAgo}m ago` : 'No data yet'}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={() => setAutoRefresh(v => !v)}
          className={`p-2 rounded-xl border transition-all ${autoRefresh ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border bg-card text-muted-foreground'}`}
        >
          {autoRefresh ? <Wifi size={18} /> : <WifiOff size={18} />}
        </button>
      </div>

      {!hasYoungAdult ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <User size={28} className="text-muted-foreground" />
          </div>
          <p className="text-foreground font-semibold text-center">Waiting for young adult to join</p>
          <p className="text-muted-foreground text-sm text-center mt-2">
            Share your invite code: <span className="font-mono font-bold text-primary">{family?.invite_code}</span>
          </p>
        </div>
      ) : (
        <>
          {/* Map */}
          <div className="flex-1 px-4 pb-2 min-h-0">
            <div className="h-full rounded-2xl overflow-hidden border border-border">
              <MapView
                latitude={lastLocation?.latitude}
                longitude={lastLocation?.longitude}
                name={family?.young_adult_name}
                timestamp={lastLocation?.created_date}
              />
            </div>
          </div>

          {/* Info card */}
          <div className="px-4 py-3">
            <div className="bg-card border border-border rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-foreground">{family?.young_adult_name || 'Young Adult'}</p>
                  {lastSeen && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Last seen: {lastSeen.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  )}
                  {lastLocation?.latitude && (
                    <p className="text-xs text-muted-foreground/60 mt-0.5 font-mono">
                      {lastLocation.latitude.toFixed(4)}, {lastLocation.longitude.toFixed(4)}
                    </p>
                  )}
                </div>
                <motion.button
                  onClick={handleCheckLocation}
                  disabled={checking || !lastLocation}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 teal-glow"
                >
                  {checking ? (
                    <RefreshCw size={15} className="animate-spin" />
                  ) : (
                    <Eye size={15} />
                  )}
                  {checking ? 'Checking...' : 'Check Now'}
                </motion.button>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="pb-20" />
    </div>
  );
}