import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Map, Activity, Home, Bell, Settings } from 'lucide-react';

export default function BottomNav({ role, unreadCount = 0 }) {
  const location = useLocation();

  const parentTabs = [
    { path: '/home/map', label: 'Map', icon: Map },
    { path: '/home/activity', label: 'Activity', icon: Activity },
    { path: '/home/settings', label: 'Settings', icon: Settings },
  ];

  const youngAdultTabs = [
    { path: '/test-child', label: 'Home', icon: Home },
    { path: '/child-activity', label: 'Activity', icon: Bell },
    { path: '/home/settings', label: 'Settings', icon: Settings },
  ];

  const tabs = role === 'parent' ? parentTabs : youngAdultTabs;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-md" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex max-w-lg mx-auto">
        {tabs.map(({ path, label, icon: Icon }) => {
          const active = location.pathname === path;
          const showBadge = label === 'Activity' && unreadCount > 0;
          return (
            <Link
              key={path}
              to={path}
              className={`flex-1 flex flex-col items-center gap-1 py-3 px-4 transition-all duration-200 select-none ${
                active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="relative select-none">
                <Icon size={20} strokeWidth={active ? 2.5 : 1.8} className="select-none" />
                {showBadge && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-destructive rounded-full text-[10px] font-bold flex items-center justify-center text-white select-none">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className={`text-[11px] font-medium select-none ${active ? 'text-primary' : ''}`}>{label}</span>
              {active && <div className="absolute bottom-0 w-8 h-0.5 bg-primary rounded-full" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}