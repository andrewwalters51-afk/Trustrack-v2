import React, { createContext, useContext, useState, useCallback } from 'react';

const FontSizeContext = createContext(null);

export const FONT_SIZES = [
  { value: 'small', label: 'Small', scale: 1.0 },
  { value: 'medium', label: 'Medium', scale: 1.12 },
  { value: 'large', label: 'Large', scale: 1.25 },
  { value: 'xlarge', label: 'Extra Large', scale: 1.4 },
  { value: 'largest', label: 'Largest', scale: 1.56 },
];

const STORAGE_KEY = 'fontScale';

function getScaleFor(value) {
  const config = FONT_SIZES.find((f) => f.value === value);
  return config ? config.scale : 1.0;
}

export function FontSizeProvider({ children }) {
  const [fontSize, setFontSizeState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY) || 'small';
    // Apply immediately during initialization to prevent flash
    document.documentElement.style.setProperty('--font-scale', String(getScaleFor(saved)));
    return saved;
  });

  const setFontSize = useCallback((value) => {
    setFontSizeState(value);
    localStorage.setItem(STORAGE_KEY, value);
    document.documentElement.style.setProperty('--font-scale', String(getScaleFor(value)));
  }, []);

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export const useFontSize = () =>
  useContext(FontSizeContext) || { fontSize: 'small', setFontSize: () => {} };