import React from 'react';
import { Link } from 'react-router-dom';

export default function LogoButton() {
  return (
    <a 
      href="https://trustrack.app" 
      target="_blank" 
      rel="noopener noreferrer"
      className="flex items-center gap-2 hover:opacity-80 transition-opacity"
    >
      <img 
        src="https://media.base44.com/images/public/6a2a6208f9bb5ea6dfd5e20a/f8b8b2228_cb50537f4_logo.png" 
        alt="TrustTrack Logo" 
        className="w-8 h-8 object-contain"
      />
    </a>
  );
}