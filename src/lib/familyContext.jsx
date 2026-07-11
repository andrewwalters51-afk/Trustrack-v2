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
      // Use secure backend function — never lists all families client-side
      const response = await base44.functions.invoke('getMyFamily', {});
      const { family: fam, role: r } = response.data;
      setFamily(fam || null);
      setRole(r || null);
    } catch (e) {
      console.error('Failed to load family:', e);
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