import React, { useEffect } from 'react';
import { useRelativeTime } from '@/lib/useRelativeTime';
import { debugTimestamp } from '@/lib/debugTimestamp';

export default function Timestamp({ utcTimestamp, label = 'Activity' }) {
  const formattedTime = useRelativeTime(utcTimestamp);
  
  useEffect(() => {
    if (utcTimestamp) {
      debugTimestamp(utcTimestamp, label);
    }
  }, [utcTimestamp, label]);
  
  return <>{formattedTime}</>;
}