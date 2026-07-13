import React from 'react';
import { Slider } from '@/components/ui/slider';
import { useFontSize, FONT_SIZES } from '@/lib/fontSizeContext';
import { Type } from 'lucide-react';

const SHORT_LABELS = ['S', 'M', 'L', 'XL', 'Max'];

export default function FontSizeSetting() {
  const { fontSize, setFontSize } = useFontSize();
  const currentIndex = Math.max(0, FONT_SIZES.findIndex((f) => f.value === fontSize));

  return (
    <div className="bg-card/70 backdrop-blur-sm glass-shadow border border-border rounded-2xl p-4 mb-4">
      <div className="flex items-center gap-2 mb-1">
        <Type size={14} className="text-muted-foreground" />
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Accessibility</p>
      </div>

      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-foreground">Font Size</span>
        <span className="text-sm text-primary font-semibold">{FONT_SIZES[currentIndex].label}</span>
      </div>

      <Slider
        value={[currentIndex]}
        onValueChange={([val]) => setFontSize(FONT_SIZES[val].value)}
        min={0}
        max={4}
        step={1}
        aria-label="Font size"
      />

      <div className="flex justify-between mt-2">
        {FONT_SIZES.map((size, i) => (
          <button
            key={size.value}
            onClick={() => setFontSize(size.value)}
            className={`text-[10px] transition-colors select-none ${
              i === currentIndex ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            {SHORT_LABELS[i]}
          </button>
        ))}
      </div>
    </div>
  );
}