import React from 'react';
import { Link } from 'react-router-dom';

export default function LogoButton({ size = 'default' }) {
  const logoSize = size === 'large' ? 'w-12 h-12' : 'w-8 h-8';

  return (
    <a
      href="https://trustrack.app"
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 hover:opacity-80 transition-opacity">
      
      <img
        src="https://media.base44.com/images/public/6a2a6208f9bb5ea6dfd5e20a/c38c36710_generated_image.png"
        alt="TrustTrack Logo"
        className={`${size === 'large' ? 'w-16 h-16' : 'w-12 h-12'} object-contain opacity-100`} />
      
    </a>);

}