import { useEffect, useState } from 'react';
import {
  buildInitialSessions,
  DEFAULT_ANIMALS,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_KINDERGARTENS,
} from '../data/initialData';
import { ActivitySession, Animal, BusinessProfile, Kindergarten } from '../types';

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
    if (!isInit) {
      return DEFAULT_KINDERGARTENS;
    }
    return readStorage<Kindergarten[]>(STORAGE_KEYS.kindergartens, DEFAULT_KINDERGARTENS);
  });

  const [animals, setAnimals] = useState<Animal[]>(() => {
    const isInit = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!isInit) {
      return DEFAULT_ANIMALS;
    }
    return readStorage<Animal[]>(STORAGE_KEYS.animals, DEFAULT_ANIMALS);
  });

  const [sessions, setSessions] = useState<ActivitySession[]>(() => {
    const isInit = localStorage.getItem(STORAGE_KEYS.initialized);
    if (!isInit) {
      return buildInitialSessions();
    }
    return readStorage<ActivitySession[]>(STORAGE_KEYS.sessions, []);
  });

  const [profile, setProfile] = useState<BusinessProfile>(() => {
    return readStorage<BusinessProfile>(STORAGE_KEYS.profile, DEFAULT_BUSINESS_PROFILE);
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.initialized, '1');
      localStorage.setItem(STORAGE_KEYS.kindergartens, JSON.stringify(kindergartens));
      localStorage.setItem(STORAGE_KEYS.animals, JSON.stringify(animals));
      localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // Ignore storage quota errors gracefully
    }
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
