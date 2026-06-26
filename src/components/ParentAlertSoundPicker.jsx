import React, { useState } from 'react';
import { Volume2, AlertTriangle, Heart } from 'lucide-react';
import {
  SOUND_OPTIONS,
  getSosSoundPreference, setSosSoundPreference,
  getCheckinSoundPreference, setCheckinSoundPreference,
  previewLocationCheckSound
} from '@/lib/locationCheckSounds';

function SoundRow({ label, icon: Icon, selected, onChange }) {
  const handleChange = (e) => {
    const id = e.target.value;
    onChange(id);
    previewLocationCheckSound(id);
  };

  const handlePreview = () => {
    previewLocationCheckSound(selected);
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 w-28 flex-shrink-0">
        <Icon size={14} className="text-muted-foreground" />
        <span className="text-xs font-medium text-foreground">{label}</span>
      </div>
      <select
        value={selected}
        onChange={handleChange}
        className="flex-1 bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring select-none cursor-pointer"
      >
        {SOUND_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>{opt.label}</option>
        ))}
      </select>
      <button
        onClick={handlePreview}
        className="w-9 h-9 flex items-center justify-center rounded-lg bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0 select-none"
        title="Preview sound"
      >
        <Volume2 size={14} className="text-primary" />
      </button>
    </div>
  );
}

export default function ParentAlertSoundPicker() {
  const [sosSound, setSosSound] = useState(() => getSosSoundPreference());
  const [checkinSound, setCheckinSound] = useState(() => getCheckinSoundPreference());

  const handleSosChange = (id) => {
    setSosSound(id);
    setSosSoundPreference(id);
  };

  const handleCheckinChange = (id) => {
    setCheckinSound(id);
    setCheckinSoundPreference(id);
  };

  return (
    <div className="bg-card/65 border border-border rounded-2xl p-4 mb-4">
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Alert Sounds</p>
      <div className="space-y-3">
        <SoundRow
          label="SOS"
          icon={AlertTriangle}
          selected={sosSound}
          onChange={handleSosChange}
        />
        <SoundRow
          label="Check-in"
          icon={Heart}
          selected={checkinSound}
          onChange={handleCheckinChange}
        />
      </div>
      <p className="text-xs text-muted-foreground/70 mt-3">Sounds played when your child sends an SOS or checks in.</p>
    </div>
  );
}