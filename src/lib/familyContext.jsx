import React, { createContext, useContext, useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

const FamilyContext = createContext(null);

export function FamilyProvider({ children, currentUser }) {
  const [family, setFamily] = useState(null);
  const [role, setRole] = useState(null); // 'parent' | 'young_adult'
  const [loading, setLoading] = useState(true);

  const loadFamily = async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      // Check if user is a parent (created the family)
      const asParent = await base44.entities.Family.filter({ parent_id: currentUser.id });
      if (asParent.length > 0) {
        setFamily(asParent[0]);
        setRole('parent');
        setLoading(false);
        return;
      }

      // Check legacy single-slot young_adult_id
      const asYoungAdult = await base44.entities.Family.filter({ young_adult_id: currentUser.id });
      if (asYoungAdult.length > 0) {
        setFamily(asYoungAdult[0]);
        setRole('young_adult');
        setLoading(false);
        return;
      }

      // Check new members array — scan all families and find membership
      const allFamilies = await base44.entities.Family.list();
      const memberOf = allFamilies.find(f =>
        Array.isArray(f.members) && f.members.some(m => m.id === currentUser.id)
      );
      if (memberOf) {
        const memberEntry = memberOf.members.find(m => m.id === currentUser.id);
        setFamily(memberOf);
        setRole(memberEntry.role);
        setLoading(false);
        return;
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadFamily(); }, [currentUser?.id]);

  // Keep family data in sync when members are added/removed
  useEffect(() => {
    if (!family?.id) return;
    const unsub = base44.entities.Family.subscribe((event) => {
      if (event.data?.id === family.id && (event.type === 'update' || event.type === 'create')) {
        setFamily(event.data);
      }
    });
    return unsub;
  }, [family?.id]);

  return (
    <FamilyContext.Provider value={{ family, role, loading, reload: loadFamily, setFamily, setRole }}>
      {children}
    </FamilyContext.Provider>
  );
}

export const useFamily = () => useContext(FamilyContext);