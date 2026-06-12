import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import LogoButton from '@/components/LogoButton';

export default function MobileHeader({ title, showBack, onBack }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/home');
    }
  };

  return (
    <header 
      className="fixed top-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-b border-border"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center justify-center px-4 py-3 max-w-lg mx-auto relative">
        <div className="absolute left-4">
          <LogoButton />
        </div>
        {showBack && (
          <button 
            onClick={handleBack} 
            className="absolute left-16 w-9 h-9 flex items-center justify-center rounded-xl hover:bg-accent/50 transition-colors select-none"
          >
            <ChevronLeft size={20} className="text-muted-foreground" />
          </button>
        )}
        <h1 className="text-lg font-bold font-heading text-primary">{title}</h1>
      </div>
    </header>
  );
}