// Web Audio API sound generators for location-check notifications.
// Each function creates its own AudioContext so it's safe to call from anywhere.

export const SOUND_OPTIONS = [
  { id: 'chingy_bell', label: 'Chingy Bell' },
  { id: 'chirp', label: 'Chirp' },
  { id: 'epic_warning', label: 'Epic Warning' },
  { id: 'plonk', label: 'Plonk' },
  { id: 'alien_alert', label: 'Alien Alert' },
  { id: 'whoop_warning', label: 'Whoop Warning' },
  { id: 'sneaky_blip', label: 'Sneaky Blip' },
  { id: 'boing', label: 'Boing!' },
  { id: 'fart_horn', label: 'Fart Horn' },
  { id: 'tada', label: 'Tada!' },
  { id: 'alien_zap', label: 'Alien Zap' },
  { id: 'sad_trombone', label: 'Sad Trombone' },
  { id: 'ninja_alert', label: 'Ninja Alert' },
];

// MP3-backed sounds mapped to their public CDN URLs
const MP3_MAP = {
  chingy_bell: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/bbb4206ea_Chingybellsound.mp3',
  chirp: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/b53ac3d1d_Chirpsound.mp3',
  epic_warning: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/b56e4ba5b_epic-warning-hit-industrial-space.mp3',
  plonk: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/13a208609_plonksound.mp3',
  alien_alert: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/eec367c57_sound-alien-alert-noise.mp3',
  whoop_warning: 'https://media.base44.com/files/public/6a2a6208f9bb5ea6dfd5e20a/cdcfd0610_whoop-warning-sound.mp3',
};

export const DEFAULT_SOUND_ID = 'ninja_alert';

const ensureCtx = (ctx) => ctx || new (window.AudioContext || window.webkitAudioContext)();

// 1. Sneaky Blip — quiet ascending two-note blip
function sneakyBlip(ctx) {
  const c = ensureCtx(ctx);
  const notes = [523.25, 783.99];
  const startTime = c.currentTime;
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'sine';
    osc.frequency.value = freq;
    const t = startTime + i * 0.12;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.15, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}

// 2. Boing! — cartoon spring bounce (pitch glide down then up)
function boing(ctx) {
  const c = ensureCtx(ctx);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = 'sine';
  const t = c.currentTime;
  osc.frequency.setValueAtTime(800, t);
  osc.frequency.exponentialRampToValueAtTime(200, t + 0.15);
  osc.frequency.exponentialRampToValueAtTime(600, t + 0.35);
  osc.frequency.exponentialRampToValueAtTime(300, t + 0.5);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  osc.start(t);
  osc.stop(t + 0.5);
}

// 3. Fart Horn — low rude buzzer
function fartHorn(ctx) {
  const c = ensureCtx(ctx);
  const osc = c.createOscillator();
  const gain = c.createGain();
  const filter = c.createBiquadFilter();
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  osc.type = 'sawtooth';
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  const t = c.currentTime;
  osc.frequency.setValueAtTime(90, t);
  osc.frequency.linearRampToValueAtTime(60, t + 0.4);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.35, t + 0.03);
  gain.gain.linearRampToValueAtTime(0.25, t + 0.2);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
  osc.start(t);
  osc.stop(t + 0.5);
}

// 4. Tada! — short triumphant fanfare arpeggio
function tada(ctx) {
  const c = ensureCtx(ctx);
  const notes = [523.25, 659.25, 783.99, 1046.50];
  const startTime = c.currentTime;
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const t = startTime + i * 0.08;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.start(t);
    osc.stop(t + 0.3);
  });
  // final chord
  const chordStart = startTime + 0.4;
  [523.25, 659.25, 783.99].forEach((freq) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, chordStart);
    gain.gain.linearRampToValueAtTime(0.2, chordStart + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, chordStart + 0.5);
    osc.start(chordStart);
    osc.stop(chordStart + 0.5);
  });
}

// 5. Alien Zap — descending sci-fi laser sweep
function alienZap(ctx) {
  const c = ensureCtx(ctx);
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.connect(gain);
  gain.connect(c.destination);
  osc.type = 'sawtooth';
  const t = c.currentTime;
  osc.frequency.setValueAtTime(1200, t);
  osc.frequency.exponentialRampToValueAtTime(80, t + 0.4);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  osc.start(t);
  osc.stop(t + 0.4);
}

// 6. Sad Trombone — classic wah-wah descending figure
function sadTrombone(ctx) {
  const c = ensureCtx(ctx);
  const notes = [349.23, 329.63, 311.13, 233.08];
  const startTime = c.currentTime;
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const t = startTime + i * 0.18;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.25, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.start(t);
    osc.stop(t + 0.25);
  });
}

// 7. Ninja Alert — the existing dissonant low tone (unchanged behaviour)
function ninjaAlert(ctx) {
  const c = ensureCtx(ctx);
  const notes = [180, 170, 160];
  const startTime = c.currentTime;
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const t = startTime + i * 0.3;
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.start(t);
    osc.stop(t + 0.6);
  });
}

const SOUND_MAP = {
  sneaky_blip: sneakyBlip,
  boing,
  fart_horn: fartHorn,
  tada,
  alien_zap: alienZap,
  sad_trombone: sadTrombone,
  ninja_alert: ninjaAlert,
};

export function playLocationCheckSound(soundId) {
  try {
    if (MP3_MAP[soundId]) {
      const audio = new Audio(MP3_MAP[soundId]);
      audio.play();
      return;
    }
    const fn = SOUND_MAP[soundId] || ninjaAlert;
    fn();
  } catch (e) {
    console.error('playLocationCheckSound error:', e);
  }
}

export function getLocationCheckSoundPreference() {
  return localStorage.getItem('locationCheckSound') || DEFAULT_SOUND_ID;
}

export function setLocationCheckSoundPreference(soundId) {
  localStorage.setItem('locationCheckSound', soundId);
}

export function previewLocationCheckSound(soundId) {
  playLocationCheckSound(soundId);
}

// ---- Parent alert sound preferences (SOS & check-in) ----

export const DEFAULT_SOS_SOUND_ID = 'epic_warning';
export const DEFAULT_CHECKIN_SOUND_ID = 'chingy_bell';

export function getSosSoundPreference() {
  return localStorage.getItem('sosAlertSound') || DEFAULT_SOS_SOUND_ID;
}

export function setSosSoundPreference(soundId) {
  localStorage.setItem('sosAlertSound', soundId);
}

export function getCheckinSoundPreference() {
  return localStorage.getItem('checkinAlertSound') || DEFAULT_CHECKIN_SOUND_ID;
}

export function setCheckinSoundPreference(soundId) {
  localStorage.setItem('checkinAlertSound', soundId);
}