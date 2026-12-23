import { useEffect, useRef, useState } from 'react';
import {
  buildInitialSessions,
  DEFAULT_ANIMALS,
  DEFAULT_BUSINESS_PROFILE,
  DEFAULT_KINDERGARTENS,
} from '../data/initialData';
import {
  ActivitySession,
  Animal,
  BusinessProfile,
  GeneralNote,
  Kindergarten,
  PriceQuote,
} from '../types';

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
  notes: 'geula_animals_notes_v1',
  quotes: 'geula_animals_quotes_v1',
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_STATUSES = new Set(['מתוכנן', 'בוצע', 'בוטל']);
const VALID_TYPES = new Set([
  'גן ילדים',
  'מעון',
  'משפחתון',
  'חוג',
  'יום הולדת',
  'קייטנה',
]);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    if (fallback && typeof fallback === 'object' && !Array.isArray(fallback)) {
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function sanitizeKindergartens(raw: unknown): Kindergarten[] {
  if (!Array.isArray(raw)) return [];
  const out: Kindergarten[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.name !== 'string' || !rec.name.trim()) continue;
    const type =
      typeof rec.type === 'string' && VALID_TYPES.has(rec.type)
        ? (rec.type as Kindergarten['type'])
        : 'גן ילדים';
    const groups = Array.isArray(rec.groups)
      ? rec.groups
          .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
          .filter((g) => typeof g.id === 'string' && typeof g.name === 'string' && g.name.trim().length > 0)
          .map((g) => ({
            id: String(g.id),
            name: String(g.name).trim(),
            price:
              typeof g.price === 'number' && Number.isFinite(g.price) && g.price >= 0
                ? g.price
                : 0,
          }))
      : undefined;
    out.push({
      id: rec.id,
      name: rec.name.trim(),
      type,
      contactName: typeof rec.contactName === 'string' ? rec.contactName.trim() : '',
      phone: typeof rec.phone === 'string' ? rec.phone.trim() : '',
      address: typeof rec.address === 'string' && rec.address.trim() ? rec.address.trim() : undefined,
      notes: typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim() : undefined,
      defaultPrice:
        typeof rec.defaultPrice === 'number' && Number.isFinite(rec.defaultPrice) && rec.defaultPrice >= 0
          ? rec.defaultPrice
          : undefined,
      groups: groups && groups.length > 0 ? groups : undefined,
    });
  }
  return out;
}

function sanitizeAnimals(raw: unknown): Animal[] {
  if (!Array.isArray(raw)) return [];
  const out: Animal[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.name !== 'string' || !rec.name.trim()) continue;
    out.push({
      id: rec.id,
      name: rec.name.trim(),
      category: typeof rec.category === 'string' && rec.category.trim() ? rec.category.trim() : 'אחר',
      careNote:
        typeof rec.careNote === 'string' && rec.careNote.trim() ? rec.careNote.trim() : undefined,
      active: typeof rec.active === 'boolean' ? rec.active : true,
    });
  }
  return out;
}

function sanitizeSessions(raw: unknown): ActivitySession[] {
  if (!Array.isArray(raw)) return [];
  const out: ActivitySession[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.kindergartenId !== 'string' || !rec.kindergartenId.trim()) continue;
    if (typeof rec.date !== 'string' || !ISO_DATE_RE.test(rec.date)) continue;
    const status =
      typeof rec.status === 'string' && VALID_STATUSES.has(rec.status)
        ? (rec.status as ActivitySession['status'])
        : 'מתוכנן';
    const animalsBrought = Array.isArray(rec.animalsBrought)
      ? rec.animalsBrought.filter((a): a is string => typeof a === 'string')
      : [];
    const groupIds = Array.isArray(rec.groupIds)
      ? rec.groupIds.filter((g): g is string => typeof g === 'string')
      : undefined;
    const groupNames = Array.isArray(rec.groupNames)
      ? rec.groupNames.filter((g): g is string => typeof g === 'string')
      : undefined;
    out.push({
      id: rec.id,
      date: rec.date,
      startTime: typeof rec.startTime === 'string' && rec.startTime ? rec.startTime : '09:00',
      endTime: typeof rec.endTime === 'string' && rec.endTime ? rec.endTime : '09:45',
      kindergartenId: rec.kindergartenId,
      groupId: typeof rec.groupId === 'string' ? rec.groupId : undefined,
      groupName: typeof rec.groupName === 'string' ? rec.groupName : undefined,
      groupIds: groupIds && groupIds.length > 0 ? groupIds : undefined,
      groupNames: groupNames && groupNames.length > 0 ? groupNames : undefined,
      animalsBrought,
      status,
      price:
        typeof rec.price === 'number' && Number.isFinite(rec.price) && rec.price >= 0
          ? rec.price
          : undefined,
      notes: typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim() : undefined,
      syncedFromMonth:
        typeof rec.syncedFromMonth === 'string' ? rec.syncedFromMonth : undefined,
    });
  }
  return out;
}

function sanitizeNotes(raw: unknown): GeneralNote[] {
  if (!Array.isArray(raw)) return [];
  const out: GeneralNote[] = [];
  const nowIso = new Date().toISOString();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.text !== 'string' || !rec.text.trim()) continue;
    const createdAt =
      typeof rec.createdAt === 'string' && rec.createdAt ? rec.createdAt : nowIso;
    const updatedAt =
      typeof rec.updatedAt === 'string' && rec.updatedAt ? rec.updatedAt : createdAt;
    out.push({
      id: rec.id,
      text: rec.text.trim(),
      createdAt,
      updatedAt,
    });
  }
  return out;
}

function sanitizeQuotes(raw: unknown): PriceQuote[] {
  if (!Array.isArray(raw)) return [];
  const out: PriceQuote[] = [];
  const nowIso = new Date().toISOString();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.clientName !== 'string' || !rec.clientName.trim()) continue;
    const quotedPrice =
      typeof rec.quotedPrice === 'number' &&
      Number.isFinite(rec.quotedPrice) &&
      rec.quotedPrice >= 0
        ? rec.quotedPrice
        : 0;
    const createdAt =
      typeof rec.createdAt === 'string' && rec.createdAt ? rec.createdAt : nowIso;
    const updatedAt =
      typeof rec.updatedAt === 'string' && rec.updatedAt ? rec.updatedAt : createdAt;
    out.push({
      id: rec.id,
      clientName: rec.clientName.trim(),
      requestDetails:
        typeof rec.requestDetails === 'string' ? rec.requestDetails.trim() : '',
      quotedPrice,
      createdAt,
      updatedAt,
    });
  }
  return out;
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

  const [notes, setNotes] = useState<GeneralNote[]>(() => {
    return sanitizeNotes(readStorage<GeneralNote[]>(STORAGE_KEYS.notes, []));
  });

  const [quotes, setQuotes] = useState<PriceQuote[]>(() => {
    return sanitizeQuotes(readStorage<PriceQuote[]>(STORAGE_KEYS.quotes, []));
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
            if (Array.isArray(data.kindergartens)) {
              setKindergartens(sanitizeKindergartens(data.kindergartens));
            }
            if (Array.isArray(data.animals)) {
              setAnimals(sanitizeAnimals(data.animals));
            }
            if (Array.isArray(data.sessions)) {
              setSessions(sanitizeSessions(data.sessions));
            }
            if (data.profile && typeof data.profile.businessName === 'string') {
              setProfile({
                businessName: data.profile.businessName.trim() || DEFAULT_BUSINESS_PROFILE.businessName,
                ownerName:
                  typeof data.profile.ownerName === 'string'
                    ? data.profile.ownerName
                    : DEFAULT_BUSINESS_PROFILE.ownerName,
                phone:
                  typeof data.profile.phone === 'string'
                    ? data.profile.phone
                    : DEFAULT_BUSINESS_PROFILE.phone,
              });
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
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(notes));
      localStorage.setItem(STORAGE_KEYS.quotes, JSON.stringify(quotes));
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
  }, [kindergartens, animals, sessions, profile, notes, quotes]);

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
        notes,
        quotes,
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
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.kindergartens) ||
        !Array.isArray(parsed.animals) ||
        !Array.isArray(parsed.sessions)
      ) {
        return { ok: false, error: 'קובץ הגיבוי אינו בפורמט תקין.' };
      }
      const nextKgs = sanitizeKindergartens(parsed.kindergartens);
      const nextAnimals = sanitizeAnimals(parsed.animals);
      const nextSessions = sanitizeSessions(parsed.sessions);
      if (parsed.kindergartens.length > 0 && nextKgs.length === 0) {
        return { ok: false, error: 'נתוני הגנים בקובץ הגיבוי אינם תקינים.' };
      }
      setKindergartens(nextKgs);
      setAnimals(nextAnimals);
      setSessions(nextSessions);
      if (Array.isArray(parsed.notes)) {
        setNotes(sanitizeNotes(parsed.notes));
      }
      if (Array.isArray(parsed.quotes)) {
        setQuotes(sanitizeQuotes(parsed.quotes));
      }
      if (parsed.profile && typeof parsed.profile === 'object' && typeof parsed.profile.businessName === 'string') {
        setProfile({
          businessName:
            parsed.profile.businessName.trim() || DEFAULT_BUSINESS_PROFILE.businessName,
          ownerName:
            typeof parsed.profile.ownerName === 'string'
              ? parsed.profile.ownerName
              : DEFAULT_BUSINESS_PROFILE.ownerName,
          phone:
            typeof parsed.profile.phone === 'string'
              ? parsed.profile.phone
              : DEFAULT_BUSINESS_PROFILE.phone,
        });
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
    notes,
    setNotes,
    quotes,
    setQuotes,
    clearSessionsOnly,
    resetToDemoData,
    exportBackupJson,
    importBackupJson,
  };
}
