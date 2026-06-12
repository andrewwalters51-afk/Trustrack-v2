import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { debugTimestamp } from '@/lib/debugTimestamp';

export default function TimestampDebug() {
  const [results, setResults] = useState([]);

  const runTests = async () => {
    const newResults = [];
    
    // Test 1: Create a notification and check its timestamp
    console.log('\n🧪 TEST 1: Create notification and verify timestamp');
    const beforeCreate = new Date();
    console.log('Before create:', beforeCreate.toISOString());
    
    const notification = await base44.entities.Notification.create({
      family_id: 'test-family',
      recipient_id: 'test-user',
      type: 'checkin',
      title: 'Test Notification',
      message: 'Test message for timestamp debugging'
    });
    
    const afterCreate = new Date();
    console.log('After create:', afterCreate.toISOString());
    console.log('Notification created_date:', notification.created_date);
    
    // Debug the timestamp
    const debug = debugTimestamp(notification.created_date, 'Test Notification');
    
    newResults.push({
      test: 'Notification Creation',
      beforeCreate: beforeCreate.toISOString(),
      afterCreate: afterCreate.toISOString(),
      notification_created_date: notification.created_date,
      debug
    });
    
    setResults(newResults);
  };

  return (
    <div className="min-h-screen bg-background px-5 pb-28" style={{ paddingTop: 'calc(56px + env(safe-area-inset-top))' }}>
      <h1 className="text-xl font-bold font-heading text-foreground mb-4">Timestamp Debug Tool</h1>
      
      <button
        onClick={runTests}
        className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold mb-6"
      >
        Run Timestamp Tests
      </button>
      
      <div className="space-y-4">
        {results.map((result, i) => (
          <div key={i} className="bg-card border border-border rounded-xl p-4">
            <h3 className="font-bold text-sm text-foreground mb-2">{result.test}</h3>
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Before:</strong> {result.beforeCreate}</p>
              <p><strong>After:</strong> {result.afterCreate}</p>
              <p><strong>DB Timestamp:</strong> {result.notification_created_date}</p>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-8 bg-card border border-border rounded-xl p-4">
        <h3 className="font-bold text-sm text-foreground mb-2">Instructions</h3>
        <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-1">
          <li>Open browser console (F12)</li>
          <li>Click "Run Timestamp Tests"</li>
          <li>Check console logs for detailed timestamp analysis</li>
          <li>Look for timezone offset and time difference calculations</li>
        </ol>
      </div>
    </div>
  );
}