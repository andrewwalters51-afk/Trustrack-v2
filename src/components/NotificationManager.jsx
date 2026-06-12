import React, { useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';

export default function NotificationManager({ currentUser, role, onSosBanner, onCheckinBanner, onLocationCheckBanner }) {
  const audioContextRef = useRef(null);

  // Play happy ascending chime (C-major arpeggio)
  const playHappySound = () => {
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
    } catch (e) {}
  };

  // Play warning sound (low descending tones)
  const playWarningSound = () => {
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
    } catch (e) {}
  };

  // Play unhappy sound (dissonant low tones)
  const playUnhappySound = () => {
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
    } catch (e) {}
  };

  // Subscribe to notifications for parents (SOS and check-in alerts)
  useEffect(() => {
    if (role !== 'parent' || !currentUser?.id) {
      console.log('⚠️ NotificationManager: Not subscribing for parent - role=', role, 'currentUser=', currentUser?.id);
      return;
    }

    console.log('👂 NotificationManager: Parent subscribing to notifications for user:', currentUser.id);
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      console.log('🔔 Notification event received:', JSON.stringify(event, null, 2));
      if (event.type === 'create' && event.data) {
        const notification = event.data;
        console.log('📩 Notification object:', notification);
        console.log('🔍 recipient_id:', notification.recipient_id, 'vs currentUser.id:', currentUser.id);
        console.log('🔍 Match:', notification.recipient_id === currentUser.id, 'Read:', notification.read);
        if (notification.recipient_id === currentUser.id && !notification.read) {
          console.log('✅ Match! Type:', notification.type);
          if (notification.type === 'sos') {
            console.log('🚨🚨🚨 SETTING SOS BANNER 🚨🚨🚨');
            onSosBanner(notification);
            playWarningSound();
          } else if (notification.type === 'checkin') {
            console.log('✅ Setting checkin banner');
            onCheckinBanner(notification);
            playHappySound();
          }
        }
      }
    });

    return () => {
      console.log('👋 NotificationManager: Unsubscribing from notifications');
      unsubscribe();
    };
  }, [role, currentUser?.id, onSosBanner, onCheckinBanner]);

  // Subscribe to notifications for young adults (location check alerts)
  useEffect(() => {
    if (role !== 'young_adult' || !currentUser?.id) {
      console.log('⚠️ NotificationManager: Not subscribing for YA - role=', role);
      return;
    }

    console.log('👂 NotificationManager: Young adult subscribing to notifications for user:', currentUser.id);
    const unsubscribe = base44.entities.Notification.subscribe((event) => {
      console.log('🔔 YA Notification event:', event);
      if (event.type === 'create' && event.data) {
        const notification = event.data;
        if (
          notification.type === 'location_checked' &&
          notification.recipient_id === currentUser.id &&
          !notification.read
        ) {
          console.log('📍 Showing location check banner');
          onLocationCheckBanner(notification);
          playUnhappySound();
        }
      }
    });

    return () => {
      console.log('👋 NotificationManager: Unsubscribing YA notifications');
      unsubscribe();
    };
  }, [role, currentUser?.id, onLocationCheckBanner]);

  return null; // This component only manages subscriptions, renders nothing
}