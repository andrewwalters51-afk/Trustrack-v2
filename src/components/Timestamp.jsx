import React from 'react';
import { useRelativeTime } from '@/lib/useRelativeTime';

export default function Timestamp({ utcTimestamp }) {
  const formattedTime = useRelativeTime(utcTimestamp);
  return <>{formattedTime}</>;
}