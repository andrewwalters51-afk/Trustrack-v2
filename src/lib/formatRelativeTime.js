/**
 * Formats a UTC timestamp to a relative time string in the user's local timezone.
 * 
 * @param {string} utcTimestamp - ISO 8601 UTC timestamp from database (e.g., "2026-06-12T14:00:00Z")
 * @returns {string} Human-readable relative time
 */
export function formatRelativeTime(utcTimestamp) {
  if (!utcTimestamp) return '';
  
  // Ensure the timestamp is treated as UTC by appending 'Z' if missing
  let normalizedTimestamp = utcTimestamp;
  if (!normalizedTimestamp.endsWith('Z') && !normalizedTimestamp.includes('+') && !normalizedTimestamp.includes('-', 10)) {
    // No timezone info, assume UTC
    normalizedTimestamp = normalizedTimestamp + 'Z';
  }
  
  const date = new Date(normalizedTimestamp);
  if (isNaN(date.getTime())) {
    console.error('[formatRelativeTime] Invalid date:', { input: utcTimestamp, normalized: normalizedTimestamp });
    return '';
  }
  
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  // Debug logging for recent items
  if (diffMins < 10) {
    console.log('⏰ [formatRelativeTime] DEBUG:', {
      input: utcTimestamp,
      normalized: normalizedTimestamp,
      parsedDate: date.toISOString(),
      parsedDateLocal: date.toLocaleString(),
      nowUTC: now.toISOString(),
      nowLocal: now.toLocaleString(),
      timezoneOffset: now.getTimezoneOffset(),
      diffMs,
      diffMins,
      diffHours,
      diffDays,
      expectedOutput: diffMins < 1 ? 'Just now' : `${diffMins}m ago`
    });
  }
  
  // Less than 1 minute
  if (diffMins < 1) {
    return 'Just now';
  }
  
  // 1-59 minutes
  if (diffMins < 60) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }
  
  // 1-23 hours
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }
  
  // Yesterday
  if (diffDays === 1) {
    return 'Yesterday';
  }
  
  // 2-7 days
  if (diffDays <= 7) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
  
  // Older than 7 days - formatted local date and time
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}