import { useEffect, useRef, useState } from 'react';
import {
  buildInitialSessions,
  DEFAULT_ANIMALS,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_KINDERGARTENS,
} from '../data/initialData';
import { ActivitySession, Animal, BusinessProfile, Kindergarten } from '../types';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  '';

const ROW_ID = 'main_kingdom';

const STORAGE_KEYS = {
  initialized: 'geula_animals_initialized_v1',
  kindergartens: 'geula_animals_kindergartens_v1',
  animals: 'geula_animals_animals_v1',
  sessions: 'geula_animals_sessions_v1',
  profile: 'geula_animals_profile_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useAppStorage() {
  const [kindergartens, setKindergartens] = useState<Kindergarten[]>(() => {
    const isInit = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!isInit) return DEFAULT_KINDERGARTENS;
    return readStorage<Kindergarten[]>(STORAGE_KEYS.kindergartens, DEFAULT_KINDERGARTENS);
  });

  const [animals, setAnimals] = useState<Animal[]>(() => {
    const isInit = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!isInit) return DEFAULT_ANIMALS;
    return readStorage<Animal[]>(STORAGE_KEYS.animals, DEFAULT_ANIMALS);
  });

  const [sessions, setSessions] = useState<ActivitySession[]>(() => {
    const isInit = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!isInit) return buildInitialSessions();
    return readStorage<ActivitySession[]>(STORAGE_KEYS.sessions, []);
  });

  const [profile, setProfile] = useState<BusinessProfile>(() => {
    return readStorage<BusinessProfile>(STORAGE_KEYS.profile, DEFAULT_BUSINESS_PROFILE);
  });

  const isLoadedFromCloud = useRef(false);

  // טעינת נתונים ישירה מ-Supabase בעת פתיחת האפליקציה
  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) {
      isLoadedFromCloud.current = true;
      return;
    }

    let cancelled = false;

    async function loadCloudData() {
      try {
        const res = await fetch(
          `${supabaseUrl}/rest/v1/app_state?id=eq.${ROW_ID}&select=*`,
          {
            headers: {
              apikey: supabaseKey,
              Authorization: `Bearer ${supabaseKey}`,
            },
          }
        );

        if (cancelled) return;

        if (res.ok) {
          const rows = await res.json();
          const data = Array.isArray(rows) ? rows[0] : null;
          if (data) {
            if (Array.isArray(data.kindergartens)) setKindergartens(data.kindergartens);
            if (Array.isArray(data.animals)) setAnimals(data.animals);
            if (Array.isArray(data.sessions)) setSessions(data.sessions);
            if (data.profile && typeof data.profile.businessName === 'string') {
              setProfile(data.profile);
            }
          }
        }
      } catch {
        // Fallback silently to local data if offline
      } finally {
        if (!cancelled) {
          isLoadedFromCloud.current = true;
        }
      }
    }

    loadCloudData();
    return () => {
      cancelled = true;
    };
  }, []);

  // שמירה אוטומטית לזיכרון המקומי ולענן (Supabase)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.initialized, '1');
      localStorage.setItem(STORAGE_KEYS.kindergartens, JSON.stringify(kindergartens));
      localStorage.setItem(STORAGE_KEYS.animals, JSON.stringify(animals));
      localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors
    }

    if (!supabaseUrl || !supabaseKey || !isLoadedFromCloud.current) return;

    const timeout = setTimeout(() => {
      fetch(`${supabaseUrl}/rest/v1/app_state`, {
        method: 'POST',
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: ROW_ID,
          kindergartens,
          animals,
          sessions,
          profile,
          updated_at: new Date().toISOString(),
        }),
      }).catch(() => {});
    }, 300);

    return () => clearTimeout(timeout);
  }, [kindergartens, animals, sessions, profile]);

  const clearSessionsOnly = () => {
    setSessions([]);
  };

  const resetToDemoData = () => {
    setKindergartens(DEFAULT_KINDERGARTENS);
    setAnimals(DEFAULT_ANIMALS);
    setSessions(buildInitialSessions());
    setProfile(DEFAULT_BUSINESS_PROFILE);
  };

  const exportBackupJson = () => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        profile,
        kindergartens,
        animals,
        sessions,
      },
      null,
      2
    );
  };

  const importBackupJson = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      if (
        !parsed ||
        !Array.isArray(parsed.kindergartens) ||
        !Array.isArray(parsed.animals) ||
        !Array.isArray(parsed.sessions)
      ) {
        return { ok: false, error: 'קובץ הגיבוי אינו בפורמט תקין.' };
      }
      setKindergartens(parsed.kindergartens);
      setAnimals(parsed.animals);
      setSessions(parsed.sessions);
      if (parsed.profile && typeof parsed.profile.businessName === 'string') {
        setProfile(parsed.profile);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'לא ניתן לקרוא את קובץ ה-JSON.' };
    }
  };

  return {
    kindergartens,
    setKindergartens,
    animals,
    setAnimals,
    sessions,
    setSessions,
    profile,
    setProfile,
    clearSessionsOnly,
    resetToDemoData,
    exportBackupJson,
    importBackupJson,
  };
}
