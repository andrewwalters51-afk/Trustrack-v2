import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { type, family_id, sender_id, sender_name, young_adult_id, parent_name, latitude, longitude } = await req.json();

    if (!type || !family_id) {
      return Response.json({ error: 'Missing required fields: type, family_id' }, { status: 400 });
    }

    // Fetch the family record to resolve recipients
    const families = await base44.asServiceRole.entities.Family.filter({ id: family_id });
    const family = families[0];
    if (!family) return Response.json({ error: 'Family not found' }, { status: 404 });

    let notifications = [];

    if (type === 'sos') {
      // Notify all parent members
      let parentIds = (family.members || []).filter(m => m.role === 'parent').map(m => m.id);
      if (parentIds.length === 0 && family.parent_id) parentIds = [family.parent_id];
      for (const pid of parentIds) {
        const notif = await base44.asServiceRole.entities.Notification.create({
          family_id,
          recipient_id: pid,
          type: 'sos',
          title: '🚨 SOS Alert',
          message: `${sender_name || 'Your young adult'} needs help! Check the app immediately.`,
          read: false,
        });
        notifications.push(notif);
      }
    } else if (type === 'checkin') {
      // Notify all parent members
      let parentIds = (family.members || []).filter(m => m.role === 'parent').map(m => m.id);
      if (parentIds.length === 0 && family.parent_id) parentIds = [family.parent_id];
      for (const pid of parentIds) {
        const notif = await base44.asServiceRole.entities.Notification.create({
          family_id,
          recipient_id: pid,
          type: 'checkin',
          title: '✅ Check-In',
          message: `${sender_name || 'Your young adult'} checked in — they're safe.`,
          read: false,
        });
        notifications.push(notif);
      }
    } else if (type === 'location_checked') {
      // Notify the specific young adult
      if (!young_adult_id) return Response.json({ error: 'Missing young_adult_id for location_checked' }, { status: 400 });
      const notif = await base44.asServiceRole.entities.Notification.create({
        family_id,
        recipient_id: young_adult_id,
        type: 'location_checked',
        title: 'Location Checked',
        message: `${parent_name || 'Your parent'} just checked your location.`,
        read: false,
      });
      notifications.push(notif);
    } else {
      return Response.json({ error: 'Invalid type. Must be sos, checkin, or location_checked' }, { status: 400 });
    }

    return Response.json({ success: true, count: notifications.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});