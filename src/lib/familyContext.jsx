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
      const families = await base44.entities.Family.filter({ parent_id: currentUser.id });
      if (families.length > 0) {
        setFamily(families[0]);
        setRole('parent');
        setLoading(false);
        return;
      }
      const joined = await base44.entities.Family.filter({ young_adult_id: currentUser.id });
      if (joined.length > 0) {
        setFamily(joined[0]);
        setRole('young_adult');
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { loadFamily(); }, [currentUser?.id]);

  return (
    <FamilyContext.Provider value={{ family, role, loading, reload: loadFamily, setFamily, setRole }}>
      {children}
    </FamilyContext.Provider>
  );
}

export const useFamily = () => useContext(FamilyContext);