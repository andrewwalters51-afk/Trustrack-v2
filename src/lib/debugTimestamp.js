/**
 * Diagnostic utility to trace timestamp calculation issues.
 * Call this to debug time difference calculations.
 */

export function debugTimestamp(utcTimestamp, label = 'Timestamp') {
  if (!utcTimestamp) {
    console.log(`❌ [${label}] No timestamp provided`);
    return null;
  }
  
  const rawTimestamp = utcTimestamp;
  const dateObj = new Date(utcTimestamp);
  
  if (isNaN(dateObj.getTime())) {
    console.log(`❌ [${label}] Invalid date: ${utcTimestamp}`);
    return null;
  }
  
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  
  console.log(`\n🕐 [${label}] TIMESTAMP AUDIT:`);
  console.log(`  Raw timestamp: ${rawTimestamp}`);
  console.log(`  Parsed Date: ${dateObj}`);
  console.log(`  Date.getTime(): ${dateObj.getTime()}`);
  console.log(`  Date.toISOString(): ${dateObj.toISOString()}`);
  console.log(`  Date.toLocaleString(): ${dateObj.toLocaleString()}`);
  console.log(`  getTimezoneOffset(): ${dateObj.getTimezoneOffset()} minutes`);
  console.log(`\n  Now: ${now}`);
  console.log(`  Now.getTime(): ${now.getTime()}`);
  console.log(`  Now.toISOString(): ${now.toISOString()}`);
  console.log(`  Now.getTimezoneOffset(): ${now.getTimezoneOffset()} minutes`);
  console.log(`\n  Difference:`);
  console.log(`    diffMs: ${diffMs} ms`);
  console.log(`    diffMins: ${diffMins} minutes`);
  console.log(`    diffHours: ${diffHours} hours`);
  console.log(`    diffDays: ${diffDays} days`);
  console.log(`\n  Expected output: ${getExpectedOutput(diffMins, diffHours, diffDays)}`);
  
  return {
    rawTimestamp,
    dateObj,
    now,
    diffMs,
    diffMins,
    diffHours,
    diffDays,
  };
}

function getExpectedOutput(diffMins, diffHours, diffDays) {
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return 'Formatted date';
}