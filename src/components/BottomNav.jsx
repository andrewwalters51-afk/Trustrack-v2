import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Map, Activity, Home, Bell, Settings } from 'lucide-react';

export default function BottomNav({ role, onTabReset }) {
  const location = useLocation();

  const handleTabClick = (e, path) => {
    if (location.pathname === path && onTabReset) {
      e.preventDefault();
      onTabReset();
    }
  };

  const parentTabs = [
    { path: '/home/map', label: 'Map', icon: Map },
    { path: '/home/activity', label: 'Activity', icon: Activity },
    { path: '/home/settings', label: 'Settings', icon: Settings },
  ];

  const youngAdultTabs = [
    { path: '/home/map', label: 'Home', icon: Home },
    { path: '/home/activity', label: 'Activity', icon: Bell },
    { path: '/home/settings', label: 'Settings', icon: Settings },
  ];

  const tabs = role === 'parent' ? parentTabs : youngAdultTabs;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/80 backdrop-blur-xl shadow-[0_-4px_20px_-4px_rgba(17,24,39,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex max-w-lg mx-auto">
        {tabs.map(({ path, label, icon: Icon }) => {
          const active = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              onClick={(e) => handleTabClick(e, path)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-4 transition-all duration-200 select-none ${
                active ? 'text-accent-warm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="relative select-none">
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} className="select-none" />
              </div>
              <span className={`text-[11px] font-medium select-none ${active ? 'text-accent-warm' : ''}`}>{label}</span>
              {active && <div className="absolute bottom-0 w-8 h-0.5 bg-accent-warm rounded-full" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}