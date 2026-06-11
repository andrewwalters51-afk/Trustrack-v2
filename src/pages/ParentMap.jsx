import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useFamily } from '@/lib/familyContext';
import MapView from '@/components/MapView';
import { Eye, User, MapPin, Clock, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow, format } from 'date-fns';

export default function ParentMap({ currentUser }) {
  const { family } = useFamily();
  const [checkins, setCheckins] = useState([]);
  const [loadingCheckins, setLoadingCheckins] = useState(true);
  const [liveLocation, setLiveLocation] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [checking, setChecking] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);

  // All young adult members
  const youngAdults = family?.members?.filter(m => m.role === 'young_adult') || 
    (family?.young_adult_id ? [{ id: family.young_adult_id, name: family.young_adult_name, role: 'young_adult' }] : []);

  useEffect(() => {
    if (!family?.id) return;
    loadCheckins();
  }, [family?.id]);

  useEffect(() => {
    if (youngAdults.length > 0 && !selectedMember) {
      setSelectedMember(youngAdults[0]);
    }
  }, [youngAdults.length]);

  const loadCheckins = async () => {
    setLoadingCheckins(true);
    const data = await base44.entities.LocationCheck.filter(
      { family_id: family.id },
      '-created_date',
      30
    );
    setCheckins(data);
    setLoadingCheckins(false);
  };

  const handleCheckNow = async () => {
    if (!selectedMember || checking) return;
    setChecking(true);

    const updates = await base44.entities.LocationUpdate.filter(
      { family_id: family.id },
      '-created_date',
      1
    );
    const loc = updates[0] || null;
    setLiveLocation(loc);

    await base44.entities.LocationCheck.create({
      family_id: family.id,
      parent_id: currentUser.id,
      parent_name: currentUser.full_name || currentUser.email,
      young_adult_id: selectedMember.id,
      latitude: loc?.latitude,
      longitude: loc?.longitude,
    });

    await base44.entities.Notification.create({
      family_id: family.id,
      recipient_id: selectedMember.id,
      type: 'location_checked',
      title: 'Location Checked',
      message: `${currentUser.full_name || 'Your parent'} just checked your location.`,
      read: false,
    });

    setShowMap(true);
    setChecking(false);
    loadCheckins();
  };

  const hasYoungAdult = youngAdults.length > 0;

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="px-5 pt-12 pb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold font-heading text-foreground">Location</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Check-in history</p>
          </div>
          {hasYoungAdult && (
            <motion.button
              onClick={handleCheckNow}
              disabled={checking}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-all disabled:opacity-50 teal-glow"
            >
              <Eye size={15} className={checking ? 'animate-pulse' : ''} />
              {checking ? 'Checking...' : 'Check Now'}
            </motion.button>
          )}
        </div>
        {youngAdults.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {youngAdults.map(m => (
              <button
                key={m.id}
                onClick={() => setSelectedMember(m)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                  selectedMember?.id === m.id
                    ? 'bg-primary/20 border border-primary/40 text-primary'
                    : 'bg-card border border-border text-muted-foreground hover:text-foreground'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {!hasYoungAdult ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
            <User size={28} className="text-muted-foreground" />
          </div>
          <p className="text-foreground font-semibold text-center">Waiting for young adult to join</p>
          <p className="text-muted-foreground text-sm text-center mt-2">
            Share your invite code from Settings so young adults can join
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-4 pb-28 min-h-0">
          {/* Live map overlay after Check Now */}
          <AnimatePresence>
            {showMap && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 rounded-2xl overflow-hidden border border-primary/40 relative"
                style={{ height: 240 }}
              >
                <MapView
                  latitude={liveLocation?.latitude}
                  longitude={liveLocation?.longitude}
                  name={selectedMember?.name || family?.young_adult_name}
                  timestamp={liveLocation?.created_date}
                />
                <button
                  onClick={() => setShowMap(false)}
                  className="absolute top-2 right-2 z-50 w-8 h-8 rounded-full bg-card/90 backdrop-blur border border-border flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <X size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Check-in list */}
          {loadingCheckins ? (
            <div className="flex justify-center py-16">
              <div className="w-7 h-7 border-4 border-border border-t-primary rounded-full animate-spin" />
            </div>
          ) : checkins.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-4">
                <MapPin size={24} className="text-muted-foreground" />
              </div>
              <p className="text-foreground font-medium">No check-ins yet</p>
              <p className="text-muted-foreground text-sm mt-1 text-center">Press "Check Now" to see {selectedMember?.name || family?.young_adult_name || 'their'} location</p>
            </div>
          ) : (
            <div className="space-y-2">
              {checkins.map((c, i) => (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <MapPin size={16} className="text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{family?.young_adult_name || 'Young Adult'}</p>
                    {c.latitude && (
                      <p className="text-xs text-muted-foreground/60 font-mono truncate">
                        {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
                    <Clock size={11} />
                    {c.created_date ? formatDistanceToNow(new Date(c.created_date + 'Z'), { addSuffix: true }) : ''}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}