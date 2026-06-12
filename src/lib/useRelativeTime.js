import { useState, useEffect } from 'react';
import { formatRelativeTime } from './formatRelativeTime';

/**
 * Hook that formats a UTC timestamp to relative time and auto-updates.
 * Updates every minute for recent items (< 24h), every hour for older items.
 * 
 * @param {string} utcTimestamp - ISO 8601 UTC timestamp from database
 * @returns {string} Human-readable relative time that auto-updates
 */
export function useRelativeTime(utcTimestamp) {
  const [formattedTime, setFormattedTime] = useState(() => formatRelativeTime(utcTimestamp));
  
  useEffect(() => {
    if (!utcTimestamp) return;
    
    // Update immediately on mount
    setFormattedTime(formatRelativeTime(utcTimestamp));
    
    const date = new Date(utcTimestamp);
    if (isNaN(date.getTime())) return;
    
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    // Update frequency based on age
    let intervalMs;
    if (diffMins < 60) {
      // Recent: update every 30 seconds for "Just now" and minute transitions
      intervalMs = 30000;
    } else if (diffMins < 1440) {
      // Less than 24h: update every minute for hour transitions
      intervalMs = 60000;
    } else {
      // Older: update every hour for day transitions
      intervalMs = 3600000;
    }
    
    const interval = setInterval(() => {
      setFormattedTime(formatRelativeTime(utcTimestamp));
    }, intervalMs);
    
    return () => clearInterval(interval);
  }, [utcTimestamp]);
  
  return formattedTime;
}