import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { young_adult_id, family_id } = body;

    if (!young_adult_id || !family_id) {
      return Response.json({ error: 'Missing young_adult_id or family_id' }, { status: 400 });
    }

    // Verify the user belongs to this family
    const families = await base44.asServiceRole.entities.Family.filter({ id: family_id });
    const family = families[0];
    if (!family) {
      return Response.json({ error: 'Family not found' }, { status: 404 });
    }

    const isParent = family.parent_id === user.id;
    const isMember = family.members?.some(m => m.id === user.id);
    const isAdmin = user.role === 'admin';

    if (!isParent && !isMember && !isAdmin) {
      return Response.json({ error: 'Not authorized to view this location' }, { status: 403 });
    }

    // Fetch the latest location update for the young adult using service role
    const updates = await base44.asServiceRole.entities.LocationUpdate.filter(
      { family_id, user_id: young_adult_id },
      '-created_date',
      1
    );

    return Response.json({ location: updates[0] || null });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});