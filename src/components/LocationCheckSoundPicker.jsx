import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { SOUND_OPTIONS, getLocationCheckSoundPreference, setLocationCheckSoundPreference, previewLocationCheckSound } from '@/lib/locationCheckSounds';

export default function LocationCheckSoundPicker() {
  const [selected, setSelected] = useState(() => getLocationCheckSoundPreference());

  const handleChange = (e) => {
    const id = e.target.value;
    setSelected(id);
    setLocationCheckSoundPreference(id);
    previewLocationCheckSound(id);
  };

  const handlePreview = () => {
    previewLocationCheckSound(selected);
  };

  return (
    <div className="bg-card/65 border border-border rounded-2xl p-4 mb-4">
      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-3">Location Check Sound</p>
      <div className="flex gap-2">
        <select
          value={selected}
          onChange={handleChange}
          className="flex-1 bg-input border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring select-none cursor-pointer"
        >
          {SOUND_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </select>
        <button
          onClick={handlePreview}
          className="w-10 h-10 flex items-center justify-center rounded-xl bg-primary/10 border border-primary/30 hover:bg-primary/20 transition-all flex-shrink-0 select-none"
          title="Preview sound"
        >
          <Volume2 size={16} className="text-primary" />
        </button>
      </div>
      <p className="text-xs text-muted-foreground/70 mt-2">Plays when a parent checks your location.</p>
    </div>
  );
}