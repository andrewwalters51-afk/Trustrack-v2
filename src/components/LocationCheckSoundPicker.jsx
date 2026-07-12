import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { SOUND_OPTIONS, getLocationCheckSoundPreference, setLocationCheckSoundPreference, previewLocationCheckSound } from '@/lib/locationCheckSounds';
import SoundPickerSheet from '@/components/SoundPickerSheet';

export default function LocationCheckSoundPicker() {
  const [selected, setSelected] = useState(() => getLocationCheckSoundPreference());

  const handleChange = (id) => {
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
        <SoundPickerSheet
          options={SOUND_OPTIONS}
          value={selected}
          onChange={handleChange}
          label="Location Check Sound"
        />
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