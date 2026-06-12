/**
 * Formats a UTC timestamp to a relative time string in the user's local timezone.
 * Automatically updates when called (caller should re-render or use interval).
 * 
 * @param {string} utcTimestamp - ISO 8601 UTC timestamp from database
 * @returns {string} Human-readable relative time
 * 
 * Examples:
 * - Just now (< 1 min)
 * - 5 minutes ago (1-59 min)
 * - 2 hours ago (1-23 hours)
 * - Yesterday
 * - 3 days ago (2-7 days)
 * - May 14, 2026 4:32 PM (> 7 days)
 */
export function formatRelativeTime(utcTimestamp) {
  if (!utcTimestamp) return '';
  
  const date = new Date(utcTimestamp);
  if (isNaN(date.getTime())) return '';
  
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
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