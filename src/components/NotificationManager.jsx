import React, { useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';

export default function NotificationManager({ currentUser, role, onSosBanner, onCheckinBanner, onLocationCheckBanner }) {
  const audioContextRef = useRef(null);
  const processedNotificationIds = useRef(new Set());
  
  // Store callbacks in refs for stable subscription (Issue 2 fix)
  const callbackRefs = useRef({
    onSosBanner,
    onCheckinBanner,
    onLocationCheckBanner,
    playWarningSound: null,
    playHappySound: null,
    playUnhappySound: null
  });
  
  // Update refs when callbacks change
  useEffect(() => {
    callbackRefs.current.onSosBanner = onSosBanner;
    callbackRefs.current.onCheckinBanner = onCheckinBanner;
    callbackRefs.current.onLocationCheckBanner = onLocationCheckBanner;
  }, [onSosBanner, onCheckinBanner, onLocationCheckBanner]);

  // Play happy ascending chime (C-major arpeggio)
  const playHappySound = useCallback(() => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const notes = [523.25, 659.25, 783.99, 1046.50];
      const startTime = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        const noteStart = startTime + i * 0.1;
        gain.gain.setValueAtTime(0, noteStart);
        gain.gain.linearRampToValueAtTime(0.3, noteStart + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.4);
        osc.start(noteStart);
        osc.stop(noteStart + 0.4);
      });
    } catch (e) {
      console.error('❌ playHappySound error:', e);
    }
  }, []);

  // Play warning sound (low descending tones)
  const playWarningSound = useCallback(() => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const notes = [300, 250, 200, 150];
      const startTime = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const noteStart = startTime + i * 0.2;
        gain.gain.setValueAtTime(0.4, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.5);
        osc.start(noteStart);
        osc.stop(noteStart + 0.5);
      });
    } catch (e) {
      console.error('❌ playWarningSound error:', e);
    }
  }, []);

  // Play unhappy sound (dissonant low tones)
  const playUnhappySound = useCallback(() => {
    try {
      const ctx = audioContextRef.current || new (window.AudioContext || window.webkitAudioContext)();
      audioContextRef.current = ctx;
      const notes = [180, 170, 160];
      const startTime = ctx.currentTime;
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const noteStart = startTime + i * 0.3;
        gain.gain.setValueAtTime(0.3, noteStart);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.6);
        osc.start(noteStart);
        osc.stop(noteStart + 0.6);
      });
    } catch (e) {
      console.error('❌ playUnhappySound error:', e);
    }
  }, []);

  // Handle notification event (Issue 4 fix - handle array events)
  const handleNotificationEvent = useCallback((event) => {
    console.log('🔔 [NotificationManager] Event received:', {
      eventType: event.type,
      hasData: !!event.data,
      isArray: Array.isArray(event.data)
    });
    
    if (event.type !== 'create' || !event.data) {
      console.log('⚠️ [NotificationManager] Skipping - not a create event or no data');
      return;
    }

    // Issue 4: Handle bulk events (array) by iterating
    const notifications = Array.isArray(event.data) ? event.data : [event.data];
    console.log('📦 [NotificationManager] Processing %d notification(s)', notifications.length);
    
    for (const notification of notifications) {
      console.log('📩 [NotificationManager] Processing notification:', {
        id: notification.id,
        type: notification.type,
        recipient_id: notification.recipient_id,
        sender_id: notification.sender_id,
        sender_name: notification.sender_name,
        read: notification.read,
        currentUser: {
          id: currentUser?.id,
          role: role,
          full_name: currentUser?.full_name
        },
        title: notification.title,
        message: notification.message
      });

      // Skip if already processed (prevent duplicates)
      if (processedNotificationIds.current.has(notification.id)) {
        console.log('⚠️ [NotificationManager] Already processed:', notification.id);
        continue;
      }

      // Check if this notification is for the current user
      const isForCurrentUser = notification.recipient_id === currentUser?.id;
      console.log('🔍 [NotificationManager] recipient_id check:', {
        notification_recipient_id: notification.recipient_id,
        currentUser_id: currentUser?.id,
        isForCurrentUser
      });
      
      if (!isForCurrentUser) {
        console.log('⚠️ [NotificationManager] Not for this user. Expected:', currentUser?.id, 'Got:', notification.recipient_id);
        continue;
      }

      // Skip if already read
      if (notification.read === true) {
        console.log('⚠️ [NotificationManager] Already read, skipping');
        continue;
      }

      // Mark as processed
      processedNotificationIds.current.add(notification.id);

      // Handle based on notification type
      if (notification.type === 'sos') {
        console.log('🚨 [NotificationManager] SOS ALERT - Triggering banner and sound for user:', currentUser?.id);
        callbackRefs.current.onSosBanner(notification);
        playWarningSound();
      } else if (notification.type === 'checkin') {
        console.log('✅ [NotificationManager] CHECK-IN - Triggering banner and sound for user:', currentUser?.id);
        callbackRefs.current.onCheckinBanner(notification);
        playHappySound();
      } else if (notification.type === 'location_checked') {
        console.log('📍 [NotificationManager] LOCATION CHECKED - Triggering banner and sound for user:', currentUser?.id);
        console.log('📍 [NotificationManager] Notification details:', {
          recipient_id: notification.recipient_id,
          sender_id: notification.sender_id,
          sender_name: notification.sender_name,
          message: notification.message
        });
        callbackRefs.current.onLocationCheckBanner(notification);
        playUnhappySound();
      } else {
        console.log('⚠️ [NotificationManager] Unknown notification type:', notification.type);
      }
    }
  }, [currentUser?.id, role]);

  // Subscribe to notifications for parents (SOS and check-in alerts) - Issue 2 fix: stable subscription
  useEffect(() => {
    if (role !== 'parent' || !currentUser?.id) {
      console.log('⚠️ [NotificationManager] Parent subscription skipped - role:', role, 'currentUser:', currentUser?.id);
      return;
    }

    console.log('🔒 [NotificationManager] Parent subscription established — stable, will not re-subscribe until role/user changes');
    console.log('👂 [NotificationManager] Subscribing for user:', currentUser.id);
    
    const unsubscribe = base44.entities.Notification.subscribe(handleNotificationEvent);

    return () => {
      console.log('👋 [NotificationManager] Parent unsubscribing from notifications');
      unsubscribe();
    };
  }, [role, currentUser?.id]);

  // Subscribe to notifications for young adults (location check alerts) - Issue 2 fix: stable subscription
  useEffect(() => {
    if (role !== 'young_adult' || !currentUser?.id) {
      console.log('⚠️ [NotificationManager] YA subscription skipped - role:', role);
      return;
    }

    console.log('🔒 [NotificationManager] YA subscription established — stable, will not re-subscribe until role/user changes');
    console.log('👂 [NotificationManager] Subscribing for user:', currentUser.id);
    
    const unsubscribe = base44.entities.Notification.subscribe(handleNotificationEvent);

    return () => {
      console.log('👋 [NotificationManager] YA unsubscribing from notifications');
      unsubscribe();
    };
  }, [role, currentUser?.id]);

  return null; // This component only manages subscriptions, renders nothing
}