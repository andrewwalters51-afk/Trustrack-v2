import React from 'react';
import { Link } from 'react-router-dom';

export default function LogoButton({ size = 'default' }) {
  return (
    <a
      href="https://trustrack.app"
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 hover:opacity-80 transition-opacity">
      
      <img
        src="https://media.base44.com/images/public/6a2a6208f9bb5ea6dfd5e20a/dc16f691f_generated_image.png"
        alt="TrustTrack Logo"
        className={`${size === 'large' ? 'w-24 h-24' : 'w-[72px] h-[72px]'} object-contain opacity-100`} />
      
    </a>);

}