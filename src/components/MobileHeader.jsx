import React, { useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import LogoButton from '@/components/LogoButton';

export default function MobileHeader({ title, showBack, onBack }) {
  const navigate = useNavigate();
  const location = useLocation();
  const headerRef = useRef(null);

  // Pages need to reserve exactly this much space at the top so their content
  // doesn't start underneath this fixed header. Measuring it here (instead of
  // letting each page guess a fixed number) keeps it correct across font sizes,
  // safe-area insets, and orientation changes.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const updateHeight = () => {
      document.documentElement.style.setProperty('--mobile-header-height', `${el.offsetHeight}px`);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/home/map', { replace: true });
    }
  };

  return (
    <header
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border shadow-[0_4px_20px_-4px_rgba(17,24,39,0.06)]"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      
      <div className="flex items-center justify-center mx-auto relative opacity-100 px-4 max-w-lg rounded-[6px_10px_4px_4px] py-4">
        <div className="absolute left-4 opacity-100">
          <LogoButton size="large" />
        </div>
        {showBack &&
        <button
          onClick={handleBack}
          className="absolute left-20 w-12 h-12 flex items-center justify-center rounded-xl hover:bg-accent/50 transition-colors select-none pr-3">
          
            <ChevronLeft size={28} className="text-muted-foreground" />
          </button>
        }
        <h1 className="font-bold font-heading text-[36px] gradient-text">{title}</h1>
      </div>
    </header>);

}