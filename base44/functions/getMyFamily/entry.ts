import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Check if user is a parent (created the family)
    const asParent = await base44.asServiceRole.entities.Family.filter({ parent_id: user.id });
    if (asParent.length > 0) {
      return Response.json({ family: asParent[0], role: 'parent' });
    }

    // Check legacy single-slot young_adult_id
    const asYoungAdult = await base44.asServiceRole.entities.Family.filter({ young_adult_id: user.id });
    if (asYoungAdult.length > 0) {
      return Response.json({ family: asYoungAdult[0], role: 'young_adult' });
    }

    // Check members array — scan all families and find membership
    const allFamilies = await base44.asServiceRole.entities.Family.list('-created_date', 100);
    const memberOf = allFamilies.find(f =>
      Array.isArray(f.members) && f.members.some(m => m.id === user.id)
    );
    if (memberOf) {
      const memberEntry = memberOf.members.find(m => m.id === user.id);
      return Response.json({ family: memberOf, role: memberEntry?.role || 'young_adult' });
    }

    return Response.json({ family: null, role: null });
  } catch (error) {
    console.error('getMyFamily error:', error.message, error.stack);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
});