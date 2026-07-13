import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';

export default function SoundPickerSheet({ options, value, onChange, label = 'Select Sound' }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value);

  const handleSelect = (id) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex-1 min-w-0 flex items-center justify-between bg-input border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring select-none cursor-pointer"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-left">{selected?.label || 'Select...'}</span>
        <ChevronDown size={16} className="text-muted-foreground flex-shrink-0 ml-2" />
      </button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>{label}</DrawerTitle>
            <DrawerDescription>Choose a sound to play</DrawerDescription>
          </DrawerHeader>
          <div className="px-2 pb-6 max-h-[50vh] overflow-y-auto" role="listbox">
            {options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={opt.id === value}
                onClick={() => handleSelect(opt.id)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-sm transition-colors select-none ${
                  opt.id === value
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-foreground hover:bg-accent/50'
                }`}
              >
                <span>{opt.label}</span>
                {opt.id === value && <Check size={18} className="text-primary flex-shrink-0" />}
              </button>
            ))}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}