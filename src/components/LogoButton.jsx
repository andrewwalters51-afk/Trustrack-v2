import React from 'react';
import { Link } from 'react-router-dom';

export default function LogoButton({ size = 'default' }) {
  return (
    <a
      href="https://trustrack.app"
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 hover:opacity-80 transition-opacity">
      
      <img src="https://base44.app/api/apps/6a2a6208f9bb5ea6dfd5e20a/files/mp/public/6a2a6208f9bb5ea6dfd5e20a/7dac15dab_logo-processed.png"

      alt="TrustTrack Logo"
      className={`${size === 'large' ? "" : 'w-[72px] h-[72px]'} opacity-100 rounded w-20 h-20 object-contain`} />
      
    </a>);

}