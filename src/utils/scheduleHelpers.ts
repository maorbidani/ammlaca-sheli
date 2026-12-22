import {
  ActivitySession,
  Animal,
  AnimalVisitRecord,
  BroughtAnimalEntry,
  BroughtAnimalSummary,
  BusinessProfile,
  Kindergarten,
  KindergartenAnimalHistory,
  KindergartenGroup,
  MonthlyGroupEarnings,
  MonthlyKindergartenSummary,
  MonthlySummaryStats,
  MonthSyncCandidate,
} from '../types';

export const HEBREW_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const HEBREW_DAYS_FULL = [
  'יום ראשון',
  'יום שני',
  'יום שלישי',
  'יום רביעי',
  'יום חמישי',
  'יום שישי',
  'יום שבת',
];

export const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIsoDate(iso: string): Date {
  if (!iso || typeof iso !== 'string') return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) {
    return new Date();
  }
  return new Date(y, m - 1, d);
}

export function getYearMonth(isoDate: string): string {
  return typeof isoDate === 'string' && isoDate.length >= 7 ? isoDate.slice(0, 7) : '';
}

export function formatYearMonth(year: number, monthIndex: number): string {
  return `${year}-${pad2(monthIndex + 1)}`;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, 1);
  return formatYearMonth(dt.getFullYear(), dt.getMonth());
}

export function formatHebrewMonthTitle(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  return `${HEBREW_MONTHS[(m || 1) - 1]} ${y}`;
}

export function formatShortDateDDMM(isoDate: string): string {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const parts = isoDate.split('-');
  if (parts.length < 3 || !parts[1] || !parts[2]) return '';
  return `${parts[2]}/${parts[1]}`;
}

export function formatFullDateDDMMYYYY(isoDate: string): string {
  if (!isoDate || typeof isoDate !== 'string') return '';
  const parts = isoDate.split('-');
  if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatHebrewDayAndDate(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  const dayName = HEBREW_DAYS_FULL[dt.getDay()] || '';
  return `${dayName}, ${formatFullDateDDMMYYYY(isoDate)}`;
}

/**
 * Strips any unsafe characters from a phone number before placing it in a tel: href.
 */
export function sanitizePhoneForTel(phone?: string | null): string {
  if (!phone || typeof phone !== 'string') return '';
  return phone.replace(/[^\d+\-*#]/g, '');
}

/**
 * Converts a local Israeli phone number into a digits-only WhatsApp wa.me path segment.
 */
export function buildWhatsAppPhone(phone?: string | null): string {
  if (!phone || typeof phone !== 'string') return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 7) return '';
  return digits.startsWith('0') ? `972${digits.slice(1)}` : digits;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export interface CalendarCell {
  date: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  dayOfWeek: number;
}

export function buildMonthGrid(yearMonth: string): CalendarCell[] {
  const [y, m] = yearMonth.split('-').map(Number);
  const monthIndex = m - 1;
  const firstDay = new Date(y, monthIndex, 1);
  const startDow = firstDay.getDay(); // 0 (Sunday) .. 6 (Saturday)
  const totalDays = getDaysInMonth(y, monthIndex);

  const cells: CalendarCell[] = [];

  // Leading days from previous month
  for (let i = startDow - 1; i >= 0; i--) {
    const dt = new Date(y, monthIndex, -i);
    cells.push({
      date: formatIsoDate(dt),
      dayNumber: dt.getDate(),
      isCurrentMonth: false,
      dayOfWeek: dt.getDay(),
    });
  }

  // Current month days
  for (let day = 1; day <= totalDays; day++) {
    const dt = new Date(y, monthIndex, day);
    cells.push({
      date: formatIsoDate(dt),
      dayNumber: day,
      isCurrentMonth: true,
      dayOfWeek: dt.getDay(),
    });
  }

  // Trailing days to complete weeks (35 or 42 cells)
  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const needed = 7 - remainder;
    for (let i = 1; i <= needed; i++) {
      const dt = new Date(y, monthIndex + 1, i);
      cells.push({
        date: formatIsoDate(dt),
        dayNumber: dt.getDate(),
        isCurrentMonth: false,
        dayOfWeek: dt.getDay(),
      });
    }
  }

  return cells;
}

export function sortSessionsByTime(sessions: ActivitySession[]): ActivitySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);
    return a.endTime.localeCompare(b.endTime);
  });
}

export function computeDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (Number.isNaN(sh) || Number.isNaN(sm) || Number.isNaN(eh) || Number.isNaN(em)) {
    return 0;
  }
  const diff = eh * 60 + em - (sh * 60 + sm);
  return diff > 0 ? diff : 0;
}

export function formatDurationHebrew(minutes: number): string {
  if (minutes <= 0) return '';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} דק׳`;
  if (mins === 0) return hrs === 1 ? 'שעה' : `${hrs} שעות`;
  return `${hrs} ש׳ ${mins} דק׳`;
}

/**
 * Returns the effective list of groups/classes for a kindergarten.
 * If no custom groups are defined yet, defaults to a single group named after the kindergarten itself.
 */
export function getEffectiveGroups(
  kindergarten?: Kindergarten | null
): KindergartenGroup[] {
  if (!kindergarten) return [];
  if (Array.isArray(kindergarten.groups) && kindergarten.groups.length > 0) {
    return kindergarten.groups;
  }
  return [
    {
      id: 'default',
      name: kindergarten.name,
      price:
        typeof kindergarten.defaultPrice === 'number' &&
        Number.isFinite(kindergarten.defaultPrice) &&
        kindergarten.defaultPrice >= 0
          ? kindergarten.defaultPrice
          : 0,
    },
  ];
}

/**
 * Formats a Hebrew group count label cleanly (e.g., 1 -> "קבוצה אחת", 2 -> "2 קבוצות", 3 -> "3 קבוצות").
 */
export function formatHebrewGroupsCount(count: number): string {
  if (count <= 1) return 'קבוצה אחת';
  return `${count} קבוצות`;
}

/**
 * Returns ALL KindergartenGroup entries associated with a session.
 * Backwards-compatible with legacy single-group sessions (groupId/groupName).
 */
export function getSessionGroups(
  session: Pick<ActivitySession, 'groupId' | 'groupName' | 'groupIds' | 'groupNames'>,
  kindergarten?: Kindergarten | null
): KindergartenGroup[] {
  if (!kindergarten) return [];
  const effective = getEffectiveGroups(kindergarten);
  if (effective.length === 0) return [];

  if (Array.isArray(session.groupIds) && session.groupIds.length > 0) {
    const uniqueIds = Array.from(new Set(session.groupIds));
    const resolved: KindergartenGroup[] = [];
    uniqueIds.forEach((gid, idx) => {
      const matched = effective.find((g) => g.id === gid);
      if (matched) {
        resolved.push(matched);
      } else if (session.groupNames?.[idx]) {
        const byName = effective.find((g) => g.name === session.groupNames![idx]);
        resolved.push(
          byName || {
            id: gid,
            name: session.groupNames![idx],
            price: typeof kindergarten.defaultPrice === 'number' ? kindergarten.defaultPrice : 0,
          }
        );
      }
    });
    if (resolved.length > 0) return resolved;
  }

  if (session.groupId) {
    const found = effective.find((g) => g.id === session.groupId);
    if (found) return [found];
  }
  if (session.groupName) {
    const foundByName = effective.find((g) => g.name === session.groupName);
    if (foundByName) return [foundByName];
  }
  return [effective[0]];
}

export function getSessionGroup(
  session: Pick<ActivitySession, 'groupId' | 'groupName' | 'groupIds' | 'groupNames'>,
  kindergarten?: Kindergarten | null
): KindergartenGroup | null {
  const groups = getSessionGroups(session, kindergarten);
  return groups[0] || null;
}

/**
 * Splits a session's total price across its included groups accurately so the group breakdown
 * always sums exactly to getSessionPrice(session, kindergarten).
 */
export function getSessionGroupsBreakdown(
  session: Pick<ActivitySession, 'price' | 'groupId' | 'groupName' | 'groupIds' | 'groupNames'>,
  kindergarten?: Kindergarten | null
): { group: KindergartenGroup; price: number }[] {
  const groups = getSessionGroups(session, kindergarten);
  if (groups.length === 0) return [];
  const totalPrice = getSessionPrice(session, kindergarten);
  if (groups.length === 1) {
    return [{ group: groups[0], price: totalPrice }];
  }

  const baseSum = groups.reduce(
    (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
    0
  );

  // When session price matches the sum of group prices (common case), return exact per-group prices.
  if (Math.abs(totalPrice - baseSum) < 0.01) {
    return groups.map((group) => ({ group, price: Math.max(0, group.price || 0) }));
  }

  // Otherwise distribute proportionally (or evenly if baseSum is 0) so the total always reconciles.
  let remaining = Math.round(totalPrice);
  return groups.map((group, idx) => {
    if (idx === groups.length - 1) {
      return { group, price: Math.max(0, remaining) };
    }
    const share =
      baseSum > 0
        ? Math.round((totalPrice * Math.max(0, group.price || 0)) / baseSum)
        : Math.round(totalPrice / groups.length);
    remaining -= share;
    return { group, price: Math.max(0, share) };
  });
}

/**
 * Returns the clean Hebrew display label for a session.
 * Always derives the primary name from kindergarten.name (never from group 1's custom name).
 * - Multi-group session: "גן חני (3 קבוצות)"
 * - Single-group session: "גן חני"
 */
export function getSessionDisplayLabel(
  session: Pick<ActivitySession, 'groupId' | 'groupName' | 'groupIds' | 'groupNames'>,
  kindergarten?: Kindergarten | null
): string {
  if (!kindergarten) return session.groupName || 'מקום לא ידוע';
  const sessionGroups = getSessionGroups(session, kindergarten);

  if (sessionGroups.length > 1) {
    return `${kindergarten.name} (${sessionGroups.length} קבוצות)`;
  }

  return kindergarten.name;
}

export interface MissingGroupsInfo {
  allGroups: KindergartenGroup[];
  allGroupsSum: number;
  selectedCount: number;
  missingCount: number;
}

/**
 * Detects when a multi-group kindergarten has only ONE active session on a given day,
 * yet that session only covers a subset of the kindergarten's defined groups.
 * Returns null when the kindergarten has <= 1 group, all groups are already included,
 * or the day is intentionally split into multiple separate sessions for that kindergarten.
 */
export function getMissingGroupsInfo(
  session: ActivitySession,
  allSessions: ActivitySession[],
  kindergarten?: Kindergarten | null
): MissingGroupsInfo | null {
  if (!kindergarten || !Array.isArray(kindergarten.groups) || kindergarten.groups.length <= 1) {
    return null;
  }
  if (session.status === 'בוטל') return null;

  const sameDaySameKgActive = allSessions.filter(
    (s) =>
      s.date === session.date &&
      s.kindergartenId === session.kindergartenId &&
      s.status !== 'בוטל'
  );
  if (sameDaySameKgActive.length > 1) return null;

  const allGroups = getEffectiveGroups(kindergarten);
  const selectedGroups = getSessionGroups(session, kindergarten);
  if (selectedGroups.length >= allGroups.length) return null;

  const allGroupsSum = allGroups.reduce(
    (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
    0
  );

  return {
    allGroups,
    allGroupsSum,
    selectedCount: selectedGroups.length,
    missingCount: allGroups.length - selectedGroups.length,
  };
}

export interface DailyPlaceSummary {
  kindergartenId: string;
  label: string;
  groupCount: number;
  sessions: ActivitySession[];
  firstSession: ActivitySession;
  totalPrice: number;
}

/**
 * Summarizes same-day sessions by kindergarten so that if a kindergarten has multiple groups
 * on the same day (either inside one multi-group session OR across multiple separate sessions),
 * calendar/weekly/daily headers show e.g. "גן תמר (2 קבוצות)" cleanly.
 */
export function buildDailyPlaceSummaries(
  daySessions: ActivitySession[],
  kindergartensMap: Record<string, Kindergarten>
): DailyPlaceSummary[] {
  const ordered = sortSessionsByTime(daySessions.filter((s) => s.status !== 'בוטל'));
  const byKg = new Map<
    string,
    {
      sessions: ActivitySession[];
      distinctGroupKeys: Set<string>;
      totalPrice: number;
    }
  >();

  for (const s of ordered) {
    const kg = kindergartensMap[s.kindergartenId];
    let bucket = byKg.get(s.kindergartenId);
    if (!bucket) {
      bucket = {
        sessions: [],
        distinctGroupKeys: new Set<string>(),
        totalPrice: 0,
      };
      byKg.set(s.kindergartenId, bucket);
    }
    bucket.sessions.push(s);
    bucket.totalPrice += getSessionPrice(s, kg);

    const groups = getSessionGroups(s, kg);
    if (groups.length > 0) {
      for (const g of groups) {
        bucket.distinctGroupKeys.add(`${g.id}::${g.name}`);
      }
    } else {
      bucket.distinctGroupKeys.add(s.id);
    }
  }

  return Array.from(byKg.entries()).map(([kindergartenId, bucket]) => {
    const kg = kindergartensMap[kindergartenId];
    const groupCount = Math.max(bucket.distinctGroupKeys.size, bucket.sessions.length);
    const label =
      kg && groupCount > 1
        ? `${kg.name} (${groupCount} קבוצות)`
        : getSessionDisplayLabel(bucket.sessions[0], kg);

    return {
      kindergartenId,
      label,
      groupCount,
      sessions: bucket.sessions,
      firstSession: bucket.sessions[0],
      totalPrice: bucket.totalPrice,
    };
  });
}

/**
 * Computes the animal history for a given kindergarten (optionally scoped to a specific group)
 * strictly BEFORE (or up to) targetDate.
 * Excludes cancelled sessions and the currently edited session ID.
 * Returns both the last visit AND the full deduplicated list of all animals already brought.
 */
export function getKindergartenAnimalHistory(
  kindergartenId: string,
  allSessions: ActivitySession[],
  animalsMap: Record<string, Animal>,
  targetDate?: string,
  excludeActivityId?: string,
  groupId?: string,
  kindergarten?: Kindergarten | null
): KindergartenAnimalHistory {
  const effectiveGroups = kindergarten ? getEffectiveGroups(kindergarten) : [];
  const defaultGroupId = effectiveGroups[0]?.id || 'default';

  const matching = allSessions
    .filter((s) => {
      if (s.kindergartenId !== kindergartenId) return false;
      if (s.id === excludeActivityId) return false;
      if (s.status === 'בוטל') return false;
      if (s.animalsBrought.length === 0) return false;
      if (targetDate && s.date > targetDate) return false;
      if (groupId) {
        if (Array.isArray(s.groupIds) && s.groupIds.length > 0) {
          if (!s.groupIds.includes(groupId)) return false;
        } else if (s.groupId) {
          if (s.groupId !== groupId) return false;
        } else if (groupId !== defaultGroupId && groupId !== 'default') {
          return false;
        }
      }
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.startTime.localeCompare(a.startTime);
    });

  const strictlyPrior = targetDate
    ? matching.filter((s) => s.date < targetDate)
    : matching;

  const historyList = strictlyPrior.length > 0 ? strictlyPrior : matching;

  const recentVisits: AnimalVisitRecord[] = historyList.map((s) => {
    const sessionGroups = kindergarten ? getSessionGroups(s, kindergarten) : [];
    const groupLabel =
      sessionGroups.length > 1
        ? `${sessionGroups.length} קבוצות`
        : s.groupName ||
          (s.groupId
            ? effectiveGroups.find((g) => g.id === s.groupId)?.name
            : undefined);
    return {
      activityId: s.id,
      date: s.date,
      startTime: s.startTime,
      groupId: s.groupId,
      groupName: groupLabel,
      animalIds: s.animalsBrought,
      animalNames: s.animalsBrought.map((id) => animalsMap[id]?.name || 'חיה'),
      status: s.status,
    };
  });

  const lastVisit = recentVisits[0] || null;
  const lastVisitId = lastVisit?.activityId;

  // Build chronological list (oldest first -> newest last)
  const chronologicalVisits = [...recentVisits].reverse();
  const broughtEntries: BroughtAnimalEntry[] = [];
  const lastBroughtDateByAnimal: Record<string, string> = {};
  const visitCountByAnimal: Record<string, number> = {};
  const broughtMap = new Map<string, BroughtAnimalSummary>();

  for (const visit of chronologicalVisits) {
    visit.animalIds.forEach((aniId, idx) => {
      const name = visit.animalNames[idx] || animalsMap[aniId]?.name || 'חיה';
      broughtEntries.push({
        activityId: visit.activityId,
        animalId: aniId,
        name,
        date: visit.date,
        startTime: visit.startTime,
        groupId: visit.groupId,
        groupName: visit.groupName,
        isLastVisit: visit.activityId === lastVisitId,
      });

      lastBroughtDateByAnimal[aniId] = visit.date;
      visitCountByAnimal[aniId] = (visitCountByAnimal[aniId] || 0) + 1;

      const existing = broughtMap.get(aniId);
      if (existing) {
        existing.count += 1;
        existing.lastDate = visit.date;
        if (!existing.dates.includes(visit.date)) {
          existing.dates.push(visit.date);
        }
        if (!existing.sessionIds.includes(visit.activityId)) {
          existing.sessionIds.push(visit.activityId);
        }
      } else {
        broughtMap.set(aniId, {
          animalId: aniId,
          name,
          count: 1,
          firstDate: visit.date,
          lastDate: visit.date,
          dates: [visit.date],
          sessionIds: [visit.activityId],
        });
      }
    });
  }

  return {
    lastVisit,
    recentVisits,
    broughtEntries,
    broughtAnimals: Array.from(broughtMap.values()),
    lastBroughtDateByAnimal,
    visitCountByAnimal,
  };
}

/**
 * Computes which occurrence of its weekday a date is within its month (1-based: 1st Sunday = 1, 2nd Sunday = 2, etc.)
 */
function getWeekdayOccurrenceInMonth(isoDate: string): { dow: number; occurrence: number } {
  const dt = parseIsoDate(isoDate);
  const dow = dt.getDay();
  const dayOfMonth = dt.getDate();
  const occurrence = Math.ceil(dayOfMonth / 7);
  return { dow, occurrence };
}

function getMonthDatesForWeekday(yearMonth: string, dow: number): string[] {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return [];
  const daysCount = getDaysInMonth(y, m - 1);
  const dates: string[] = [];
  for (let day = 1; day <= daysCount; day++) {
    const dt = new Date(y, m - 1, day);
    if (dt.getDay() === dow) {
      dates.push(formatIsoDate(dt));
    }
  }
  return dates;
}

function diffDaysUtc(fromIso: string, toIso: string): number {
  const [fy, fm, fd] = fromIso.split('-').map(Number);
  const [ty, tm, td] = toIso.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/**
 * Generates a Month Sync Plan copying the schedule structure (weekdays, biweekly rotations, exact minutes, kindergartens)
 * from sourceYearMonth into targetYearMonth, while attaching each kindergarten's most recent animal history!
 */
export function buildMonthSyncCandidates(
  allSessions: ActivitySession[],
  kindergartensMap: Record<string, Kindergarten>,
  animalsMap: Record<string, Animal>,
  sourceYearMonth: string,
  targetYearMonth: string,
  includeOneOffBirthdays: boolean
): MonthSyncCandidate[] {
  const sourceSessions = allSessions
    .filter((s) => {
      if (getYearMonth(s.date) !== sourceYearMonth) return false;
      if (s.status === 'בוטל') return false;
      const kg = kindergartensMap[s.kindergartenId];
      if (!kg) return false;
      if (!includeOneOffBirthdays && kg.type === 'יום הולדת') return false;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });

  if (sourceSessions.length === 0) return [];

  // Index source sessions by date and by `${dow}-${occurrence}`
  const byDate = new Map<string, ActivitySession[]>();
  const byDowOcc = new Map<string, ActivitySession[]>();

  for (const s of sourceSessions) {
    const dateList = byDate.get(s.date) || [];
    dateList.push(s);
    byDate.set(s.date, dateList);

    const { dow, occurrence } = getWeekdayOccurrenceInMonth(s.date);
    const key = `${dow}-${occurrence}`;
    const list = byDowOcc.get(key) || [];
    list.push(s);
    byDowOcc.set(key, list);
  }

  // Per-weekday metadata: detect biweekly (every-other-week) kindergartens so 5-week months
  // and month boundaries never duplicate the same kindergarten two weeks in a row.
  interface BiweeklyRule {
    kgId: string;
    activeParity: 0 | 1; // 0 = even source index, 1 = odd source index
    anchorDate: string;
    anchorIndex: number;
    latestSessions: ActivitySession[];
    sessionsByOcc: Map<number, ActivitySession[]>;
  }

  const biweeklyByDow = new Map<number, BiweeklyRule[]>();
  const biweeklyKgIdsByDow = new Map<number, Set<string>>();
  const fallbackNonBiweeklyByDow = new Map<number, ActivitySession[]>();

  for (let dow = 0; dow < 7; dow++) {
    const sourceDowDates = getMonthDatesForWeekday(sourceYearMonth, dow);
    const kgIdsOnDow = Array.from(
      new Set(
        sourceDowDates.flatMap((d) => (byDate.get(d) || []).map((s) => s.kindergartenId))
      )
    );

    const rules: BiweeklyRule[] = [];
    const biweeklySet = new Set<string>();

    if (sourceDowDates.length >= 3) {
      const anchorIndex = sourceDowDates.length - 1;
      const anchorDate = sourceDowDates[anchorIndex];

      for (const kgId of kgIdsOnDow) {
        let evenTrue = 0;
        let evenFalse = 0;
        let oddTrue = 0;
        let oddFalse = 0;
        const sessionsByOcc = new Map<number, ActivitySession[]>();
        let latestSessions: ActivitySession[] = [];

        sourceDowDates.forEach((iso, idx) => {
          const matches = (byDate.get(iso) || []).filter((s) => s.kindergartenId === kgId);
          if (matches.length > 0) {
            sessionsByOcc.set(idx + 1, matches);
            latestSessions = matches;
            if (idx % 2 === 0) evenTrue++;
            else oddTrue++;
          } else {
            if (idx % 2 === 0) evenFalse++;
            else oddFalse++;
          }
        });

        const isEvenOnly = evenTrue >= 2 && evenFalse === 0 && oddTrue === 0;
        const isOddOnly = oddTrue >= 2 && oddFalse === 0 && evenTrue === 0;

        if (isEvenOnly || isOddOnly) {
          biweeklySet.add(kgId);
          rules.push({
            kgId,
            activeParity: isEvenOnly ? 0 : 1,
            anchorDate,
            anchorIndex,
            latestSessions,
            sessionsByOcc,
          });
        }
      }
    }

    if (rules.length > 0) {
      biweeklyByDow.set(dow, rules);
      biweeklyKgIdsByDow.set(dow, biweeklySet);
    }

    // Fallback for non-biweekly weekdays when target has an extra occurrence (e.g. week 5)
    // or source had completely empty weeks.
    let bestList: ActivitySession[] = [];
    for (let occ = 1; occ <= 5; occ++) {
      const list = (byDowOcc.get(`${dow}-${occ}`) || []).filter(
        (s) => !biweeklySet.has(s.kindergartenId)
      );
      if (list.length > bestList.length) {
        bestList = list;
      }
    }
    if (bestList.length > 0) {
      fallbackNonBiweeklyByDow.set(dow, bestList);
    }
  }

  const [ty, tm] = targetYearMonth.split('-').map(Number);
  const targetDaysCount = getDaysInMonth(ty, tm - 1);
  const candidates: MonthSyncCandidate[] = [];

  for (let day = 1; day <= targetDaysCount; day++) {
    const dt = new Date(ty, tm - 1, day);
    const targetIso = formatIsoDate(dt);
    const { dow, occurrence } = getWeekdayOccurrenceInMonth(targetIso);

    const templateList: ActivitySession[] = [];

    // 1) Biweekly kindergartens continue their exact 2-week calendar parity from source's last date
    const biweeklyRules = biweeklyByDow.get(dow) || [];
    const biweeklySet = biweeklyKgIdsByDow.get(dow) || new Set<string>();
    for (const rule of biweeklyRules) {
      const weeksDiff = Math.round(diffDaysUtc(rule.anchorDate, targetIso) / 7);
      const targetParity = ((rule.anchorIndex + weeksDiff) % 2 + 2) % 2;
      if (targetParity !== rule.activeParity) continue;

      const sameOccSessions = rule.sessionsByOcc.get(occurrence);
      const chosen =
        sameOccSessions && sameOccSessions.length > 0
          ? sameOccSessions
          : rule.latestSessions;
      templateList.push(...chosen);
    }

    // 2) Non-biweekly kindergartens follow occurrence matching (with fallback only on empty source weeks)
    const exactMatchAll = byDowOcc.get(`${dow}-${occurrence}`) || [];
    const exactNonBiweekly = exactMatchAll.filter(
      (s) => !biweeklySet.has(s.kindergartenId)
    );
    if (exactNonBiweekly.length > 0) {
      templateList.push(...exactNonBiweekly);
    } else if (exactMatchAll.length === 0) {
      const fallback = fallbackNonBiweeklyByDow.get(dow);
      if (fallback && fallback.length > 0) {
        templateList.push(...fallback);
      }
    }

    if (templateList.length === 0) continue;

    templateList.sort((a, b) => a.startTime.localeCompare(b.startTime));

    const seenOnTargetDate = new Set<string>();
    for (const src of templateList) {
      const kg = kindergartensMap[src.kindergartenId];
      if (!kg) continue;

      const groupKey =
        Array.isArray(src.groupIds) && src.groupIds.length > 0
          ? `ids:${Array.from(new Set(src.groupIds)).sort().join(',')}`
          : `id:${src.groupId || src.groupName || 'default'}`;
      const dedupKey = `${src.kindergartenId}|${src.startTime}|${src.endTime}|${groupKey}`;
      if (seenOnTargetDate.has(dedupKey)) continue;
      seenOnTargetDate.add(dedupKey);

      const matchedGroup = getSessionGroup(src, kg);
      const history = getKindergartenAnimalHistory(
        src.kindergartenId,
        allSessions,
        animalsMap,
        targetIso,
        undefined,
        matchedGroup?.id,
        kg
      );

      candidates.push({
        sourceActivityId: src.id,
        targetDate: targetIso,
        startTime: src.startTime,
        endTime: src.endTime,
        kindergartenId: kg.id,
        kindergartenName: kg.name,
        kindergartenType: kg.type,
        groupId: src.groupId || (matchedGroup && matchedGroup.id !== 'default' ? matchedGroup.id : undefined),
        groupName: src.groupName || (matchedGroup && matchedGroup.name !== kg.name ? matchedGroup.name : undefined),
        groupIds: src.groupIds && src.groupIds.length > 0 ? [...src.groupIds] : undefined,
        groupNames: src.groupNames && src.groupNames.length > 0 ? [...src.groupNames] : undefined,
        previousAnimalNames: history.lastVisit?.animalNames || [],
        lastVisitDate: history.lastVisit?.date || null,
        price: getSessionPrice(src, kg) || undefined,
        notes: src.notes,
      });
    }
  }

  return candidates;
}

export function getSessionPrice(
  session: Pick<ActivitySession, 'price' | 'groupId' | 'groupName' | 'groupIds' | 'groupNames'>,
  kindergarten?: Pick<Kindergarten, 'defaultPrice' | 'groups' | 'name'> | null
): number {
  if (typeof session.price === 'number' && Number.isFinite(session.price) && session.price >= 0) {
    return session.price;
  }
  if (kindergarten && Array.isArray(kindergarten.groups) && kindergarten.groups.length > 0) {
    if (Array.isArray(session.groupIds) && session.groupIds.length > 0) {
      const uniqueIds = Array.from(new Set(session.groupIds));
      const matchedSum = uniqueIds.reduce((sum, gid) => {
        const grp = kindergarten.groups!.find((g) => g.id === gid);
        return sum + (grp && Number.isFinite(grp.price) && grp.price >= 0 ? grp.price : 0);
      }, 0);
      return matchedSum;
    }
    const byId = session.groupId
      ? kindergarten.groups.find((g) => g.id === session.groupId)
      : undefined;
    const byName =
      !byId && session.groupName
        ? kindergarten.groups.find((g) => g.name === session.groupName)
        : undefined;
    const matched = byId || byName;
    if (matched && typeof matched.price === 'number' && Number.isFinite(matched.price) && matched.price >= 0) {
      return matched.price;
    }
  }
  if (
    kindergarten &&
    typeof kindergarten.defaultPrice === 'number' &&
    Number.isFinite(kindergarten.defaultPrice) &&
    kindergarten.defaultPrice >= 0
  ) {
    return kindergarten.defaultPrice;
  }
  return 0;
}

export function formatShekels(amount: number): string {
  return `${Math.round(amount).toLocaleString('he-IL')} ₪`;
}

export function computeMonthlySummaryStats(
  sessions: ActivitySession[],
  kindergartensMap: Record<string, Kindergarten>,
  yearMonth: string
): MonthlySummaryStats {
  const monthSessions = sessions.filter(
    (s) => getYearMonth(s.date) === yearMonth && s.status !== 'בוטל'
  );

  let completedCount = 0;
  let plannedCount = 0;
  let activationsCount = 0;
  let classesCount = 0;
  let birthdaysCount = 0;
  let earnedActual = 0;
  let expectedPlanned = 0;
  const earnedByGroup = {
    activations: 0,
    classes: 0,
    birthdays: 0,
  };
  const totalByGroup = {
    activations: 0,
    classes: 0,
    birthdays: 0,
  };
  const categories = {
    activations: {
      count: 0,
      completedCount: 0,
      plannedCount: 0,
      actualEarnings: 0,
      plannedEarnings: 0,
      totalEarnings: 0,
    },
    classes: {
      count: 0,
      completedCount: 0,
      plannedCount: 0,
      actualEarnings: 0,
      plannedEarnings: 0,
      totalEarnings: 0,
    },
    birthdays: {
      count: 0,
      completedCount: 0,
      plannedCount: 0,
      actualEarnings: 0,
      plannedEarnings: 0,
      totalEarnings: 0,
    },
  };

  for (const s of monthSessions) {
    const kg = kindergartensMap[s.kindergartenId];
    const price = getSessionPrice(s, kg);
    const kgType = kg?.type;
    const groupKey =
      kgType === 'יום הולדת'
        ? 'birthdays'
        : kgType === 'חוג'
        ? 'classes'
        : 'activations';

    categories[groupKey].count += 1;
    categories[groupKey].totalEarnings += price;
    totalByGroup[groupKey] += price;

    if (groupKey === 'birthdays') birthdaysCount += 1;
    else if (groupKey === 'classes') classesCount += 1;
    else activationsCount += 1;

    if (s.status === 'בוצע') {
      completedCount += 1;
      earnedActual += price;
      earnedByGroup[groupKey] += price;
      categories[groupKey].completedCount += 1;
      categories[groupKey].actualEarnings += price;
    } else {
      plannedCount += 1;
      expectedPlanned += price;
      categories[groupKey].plannedCount += 1;
      categories[groupKey].plannedEarnings += price;
    }
  }

  return {
    totalActive: monthSessions.length,
    completedCount,
    plannedCount,
    activationsCount,
    classesCount,
    birthdaysCount,
    earnedActual,
    expectedPlanned,
    totalProjected: earnedActual + expectedPlanned,
    earnedByGroup,
    totalByGroup,
    categories,
  };
}

/**
 * Groups monthly sessions by kindergarten, keeping each group/class priced and totaled separately inside its kindergarten unit.
 */
export function computeMonthlyKindergartenSummaries(
  sessions: ActivitySession[],
  kindergartensMap: Record<string, Kindergarten>,
  yearMonth: string
): MonthlyKindergartenSummary[] {
  const monthSessions = sessions.filter(
    (s) => getYearMonth(s.date) === yearMonth && s.status !== 'בוטל'
  );

  const byKg = new Map<
    string,
    {
      kg: Kindergarten;
      groupsMap: Map<string, MonthlyGroupEarnings>;
    }
  >();

  for (const s of monthSessions) {
    const kg = kindergartensMap[s.kindergartenId];
    if (!kg) continue;

    let entry = byKg.get(kg.id);
    if (!entry) {
      entry = { kg, groupsMap: new Map() };
      byKg.set(kg.id, entry);
    }

    const breakdown = getSessionGroupsBreakdown(s, kg);
    for (const { group: matchedGroup, price } of breakdown) {
      const groupId = matchedGroup.id || 'default';
      const groupName = matchedGroup.name?.trim() || kg.name;
      const groupKey = `${groupId}::${groupName}`;

      let groupStats = entry.groupsMap.get(groupKey);
      if (!groupStats) {
        groupStats = {
          groupKey,
          groupId: groupId !== 'default' ? groupId : undefined,
          groupName,
          sessionsCount: 0,
          completedCount: 0,
          plannedCount: 0,
          actualEarnings: 0,
          plannedEarnings: 0,
          totalEarnings: 0,
        };
        entry.groupsMap.set(groupKey, groupStats);
      }

      groupStats.sessionsCount += 1;
      groupStats.totalEarnings += price;
      if (s.status === 'בוצע') {
        groupStats.completedCount += 1;
        groupStats.actualEarnings += price;
      } else {
        groupStats.plannedCount += 1;
        groupStats.plannedEarnings += price;
      }
    }
  }

  return Array.from(byKg.values())
    .map(({ kg, groupsMap }) => {
      const groups = Array.from(groupsMap.values());
      const definedGroupsCount = kg.groups?.length || 0;
      const kgSessionsCount = monthSessions.filter((s) => s.kindergartenId === kg.id).length;
      return {
        kindergartenId: kg.id,
        kindergartenName: kg.name,
        kindergartenType: kg.type,
        totalSessions: kgSessionsCount,
        actualEarnings: groups.reduce((sum, g) => sum + g.actualEarnings, 0),
        plannedEarnings: groups.reduce((sum, g) => sum + g.plannedEarnings, 0),
        totalEarnings: groups.reduce((sum, g) => sum + g.totalEarnings, 0),
        hasMultipleGroups: groups.length > 1 || definedGroupsCount > 1,
        groups,
      };
    })
    .sort((a, b) => b.totalEarnings - a.totalEarnings);
}

export function buildMonthlySummaryText(
  yearMonth: string,
  stats: MonthlySummaryStats,
  profile: BusinessProfile,
  kgSummaries: MonthlyKindergartenSummary[] = []
): string {
  const monthTitle = formatHebrewMonthTitle(yearMonth);
  const lines = [
    `📊 *סיכום חודשי — ${profile.businessName}*`,
    `🗓️ חודש: ${monthTitle}`,
    ``,
    `📌 *פירוט פעילויות ורווחים לפי קטגוריה:*`,
    `• גנים והפעלות: ${stats.activationsCount} פעילויות · כלל רווחים: ${formatShekels(stats.totalByGroup.activations)} (בוצע: ${formatShekels(stats.categories.activations.actualEarnings)})`,
    `• חוגים: ${stats.classesCount} פעילויות · כלל רווחים: ${formatShekels(stats.totalByGroup.classes)} (בוצע: ${formatShekels(stats.categories.classes.actualEarnings)})`,
    `• ימי הולדת: ${stats.birthdaysCount} אירועים · כלל רווחים: ${formatShekels(stats.totalByGroup.birthdays)} (בוצע: ${formatShekels(stats.categories.birthdays.actualEarnings)})`,
    `• סה״כ פעילויות בחודש: ${stats.totalActive} (בוצעו: ${stats.completedCount} · מתוכננות: ${stats.plannedCount})`,
  ];

  if (kgSummaries.length > 0) {
    lines.push(``, `🏫 *פירוט לפי גנים וקבוצות:*`);
    for (const kg of kgSummaries) {
      if (kg.hasMultipleGroups) {
        lines.push(`• ${kg.kindergartenName} (סה״כ: ${formatShekels(kg.totalEarnings)}):`);
        for (const g of kg.groups) {
          lines.push(
            `   - ${g.groupName}: ${g.sessionsCount} פעילויות · ${formatShekels(g.totalEarnings)} (בוצע: ${formatShekels(g.actualEarnings)})`
          );
        }
      } else {
        lines.push(
          `• ${kg.kindergartenName}: ${kg.totalSessions} פעילויות · ${formatShekels(kg.totalEarnings)}`
        );
      }
    }
  }

  lines.push(
    ``,
    `💰 *סיכום כספי כולל:*`,
    `• הכנסה בפועל (בוצע): ${formatShekels(stats.earnedActual)}`,
    `• צפי מתוכנן (מתוכנן): ${formatShekels(stats.expectedPlanned)}`,
    `• סה״כ כלל רווחי החודש: ${formatShekels(stats.totalProjected)}`
  );

  return lines.join('\n');
}

/**
 * Generates clean WhatsApp-ready Hebrew End-of-Day Report text
 */
export function buildDailyReportText(
  dateIso: string,
  sessions: ActivitySession[],
  kindergartensMap: Record<string, Kindergarten>,
  animalsMap: Record<string, Animal>,
  profile: BusinessProfile
): string {
  const activeSessions = sortSessionsByTime(sessions).filter((s) => s.status !== 'בוטל');
  const header = `🐾 *דו״ח יומי — ${profile.businessName}*\n📅 ${formatHebrewDayAndDate(dateIso)}\n📞 ${profile.phone}\n`;

  if (activeSessions.length === 0) {
    return `${header}\nלא נרשמו פעילויות ליום זה.`;
  }

  let dayTotalIncome = 0;

  const lines = activeSessions.map((s, idx) => {
    const kg = kindergartensMap[s.kindergartenId];
    const displayLabel = getSessionDisplayLabel(s, kg);
    const kgName = kg ? `${displayLabel} (${kg.type})` : 'מקום לא ידוע';
    const phone = kg?.phone ? `טלפון: ${kg.phone}` : 'ללא טלפון';
    const contact = kg?.contactName ? ` · איש קשר: ${kg.contactName}` : '';
    const animals =
      s.animalsBrought.length > 0
        ? s.animalsBrought.map((id) => animalsMap[id]?.name || 'חיה').join(', ')
        : 'טרם צוינה חיה';
    const statusLabel = s.status === 'בוצע' ? '✓ בוצע' : 'מתוכנן';
    const price = getSessionPrice(s, kg);
    dayTotalIncome += price;
    const priceText = price > 0 ? ` · ${formatShekels(price)}` : '';
    const breakdown = getSessionGroupsBreakdown(s, kg);
    const groupsLine =
      breakdown.length > 1
        ? `\n   קבוצות: ${breakdown.map((b) => `${b.group.name} (${formatShekels(b.price)})`).join(' · ')}`
        : '';
    const noteLine = s.notes ? `\n   הערה: ${s.notes}` : '';

    return `${idx + 1}. ⏰ *${s.startTime}–${s.endTime}* | *${kgName}*${priceText}${groupsLine}\n   🐾 חיה: ${animals} (${statusLabel})\n   📞 ${phone}${contact}${noteLine}`;
  });

  const totalMinutes = activeSessions.reduce(
    (sum, s) => sum + computeDurationMinutes(s.startTime, s.endTime),
    0
  );
  const incomeSummary =
    dayTotalIncome > 0 ? ` · הכנסה ליום: ${formatShekels(dayTotalIncome)}` : '';

  const summary = `\n\n📊 סה״כ פעילויות: ${activeSessions.length} · זמן פעילות כולל: ${formatDurationHebrew(totalMinutes) || '—'}${incomeSummary}`;
  return `${header}\n${lines.join('\n\n')}${summary}`;
}

/**
 * Generates all dates in the same month matching the same weekday from startDate onward
 */
export function getRemainingWeekdaysInMonth(startIsoDate: string): string[] {
  const startDt = parseIsoDate(startIsoDate);
  const year = startDt.getFullYear();
  const month = startDt.getMonth();
  const targetDow = startDt.getDay();
  const totalDays = getDaysInMonth(year, month);
  const dates: string[] = [];

  for (let day = startDt.getDate(); day <= totalDays; day++) {
    const dt = new Date(year, month, day);
    if (dt.getDay() === targetDow) {
      dates.push(formatIsoDate(dt));
    }
  }
  return dates;
}
