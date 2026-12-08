import {
  ActivitySession,
  Animal,
  AnimalVisitRecord,
  BusinessProfile,
  Kindergarten,
  KindergartenAnimalHistory,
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
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getYearMonth(isoDate: string): string {
  return isoDate.slice(0, 7);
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
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

export function formatFullDateDDMMYYYY(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export function formatHebrewDayAndDate(isoDate: string): string {
  const dt = parseIsoDate(isoDate);
  const dayName = HEBREW_DAYS_FULL[dt.getDay()];
  return `${dayName}, ${formatFullDateDDMMYYYY(isoDate)}`;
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
 * Computes the animal history for a given kindergarten strictly BEFORE (or up to) targetDate.
 * Excludes cancelled sessions and the currently edited session ID.
 * If a past session doesn't yet have animals logged, we still keep searching earlier sessions that DO have animals logged
 * so "lastVisit" accurately surfaces the last animal brought!
 */
export function getKindergartenAnimalHistory(
  kindergartenId: string,
  allSessions: ActivitySession[],
  animalsMap: Record<string, Animal>,
  targetDate?: string,
  excludeActivityId?: string
): KindergartenAnimalHistory {
  const matching = allSessions
    .filter((s) => {
      if (s.kindergartenId !== kindergartenId) return false;
      if (s.id === excludeActivityId) return false;
      if (s.status === 'בוטל') return false;
      if (s.animalsBrought.length === 0) return false;
      if (targetDate && s.date > targetDate) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.startTime.localeCompare(a.startTime);
    });

  // If targetDate is provided, filter out sessions on the exact same date that start AFTER or equal if needed,
  // or keep sessions strictly before targetDate as primary prior history.
  const strictlyPrior = targetDate
    ? matching.filter((s) => s.date < targetDate)
    : matching;

  const historyList = strictlyPrior.length > 0 ? strictlyPrior : matching;

  const recentVisits: AnimalVisitRecord[] = historyList.map((s) => ({
    activityId: s.id,
    date: s.date,
    startTime: s.startTime,
    animalIds: s.animalsBrought,
    animalNames: s.animalsBrought.map((id) => animalsMap[id]?.name || 'חיה'),
    status: s.status,
  }));

  const lastBroughtDateByAnimal: Record<string, string> = {};
  const visitCountByAnimal: Record<string, number> = {};

  for (const visit of recentVisits) {
    for (const aniId of visit.animalIds) {
      if (!lastBroughtDateByAnimal[aniId]) {
        lastBroughtDateByAnimal[aniId] = visit.date;
      }
      visitCountByAnimal[aniId] = (visitCountByAnimal[aniId] || 0) + 1;
    }
  }

  return {
    lastVisit: recentVisits[0] || null,
    recentVisits,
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

/**
 * Generates a Month Sync Plan copying the schedule structure (weekdays, occurrence index, exact minutes, kindergartens)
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

  // Map by `${dow}-${occurrence}` -> sessions
  const byDowOcc = new Map<string, ActivitySession[]>();
  const maxOccByDow = new Map<number, number>();

  for (const s of sourceSessions) {
    const { dow, occurrence } = getWeekdayOccurrenceInMonth(s.date);
    const key = `${dow}-${occurrence}`;
    const list = byDowOcc.get(key) || [];
    list.push(s);
    byDowOcc.set(key, list);

    const curMax = maxOccByDow.get(dow) || 0;
    if (occurrence > curMax) {
      maxOccByDow.set(dow, occurrence);
    }
  }

  // Also fallback: if target has occurrence 5 and source only had 4 (or occurrence 1 didn't have sessions because month started mid-week),
  // find the most common / representative occurrence for each weekday in source month
  const fallbackByDow = new Map<number, ActivitySession[]>();
  for (let dow = 0; dow < 7; dow++) {
    // Prefer occurrence 2 or 3 or whichever has most sessions for that weekday
    let bestList: ActivitySession[] = [];
    for (let occ = 1; occ <= 5; occ++) {
      const list = byDowOcc.get(`${dow}-${occ}`) || [];
      if (list.length > bestList.length) {
        bestList = list;
      }
    }
    if (bestList.length > 0) {
      fallbackByDow.set(dow, bestList);
    }
  }

  const [ty, tm] = targetYearMonth.split('-').map(Number);
  const targetDaysCount = getDaysInMonth(ty, tm - 1);
  const candidates: MonthSyncCandidate[] = [];

  for (let day = 1; day <= targetDaysCount; day++) {
    const dt = new Date(ty, tm - 1, day);
    const targetIso = formatIsoDate(dt);
    const { dow, occurrence } = getWeekdayOccurrenceInMonth(targetIso);

    const exactMatch = byDowOcc.get(`${dow}-${occurrence}`);
    const templateList = exactMatch && exactMatch.length > 0 ? exactMatch : fallbackByDow.get(dow);

    if (!templateList || templateList.length === 0) continue;

    for (const src of templateList) {
      const kg = kindergartensMap[src.kindergartenId];
      if (!kg) continue;

      // Compute history up to the target date (including source month sessions!)
      const history = getKindergartenAnimalHistory(
        src.kindergartenId,
        allSessions,
        animalsMap,
        targetIso
      );

      candidates.push({
        sourceActivityId: src.id,
        targetDate: targetIso,
        startTime: src.startTime,
        endTime: src.endTime,
        kindergartenId: kg.id,
        kindergartenName: kg.name,
        kindergartenType: kg.type,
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
  session: Pick<ActivitySession, 'price'>,
  kindergarten?: Pick<Kindergarten, 'defaultPrice'> | null
): number {
  if (typeof session.price === 'number' && Number.isFinite(session.price) && session.price >= 0) {
    return session.price;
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

export function buildMonthlySummaryText(
  yearMonth: string,
  stats: MonthlySummaryStats,
  profile: BusinessProfile
): string {
  const monthTitle = formatHebrewMonthTitle(yearMonth);
  return [
    `📊 *סיכום חודשי — ${profile.businessName}*`,
    `🗓️ חודש: ${monthTitle}`,
    ``,
    `📌 *פירוט פעילויות ורווחים לפי קטגוריה:*`,
    `• גנים והפעלות: ${stats.activationsCount} פעילויות · כלל רווחים: ${formatShekels(stats.totalByGroup.activations)} (בוצע: ${formatShekels(stats.categories.activations.actualEarnings)})`,
    `• חוגים: ${stats.classesCount} פעילויות · כלל רווחים: ${formatShekels(stats.totalByGroup.classes)} (בוצע: ${formatShekels(stats.categories.classes.actualEarnings)})`,
    `• ימי הולדת: ${stats.birthdaysCount} אירועים · כלל רווחים: ${formatShekels(stats.totalByGroup.birthdays)} (בוצע: ${formatShekels(stats.categories.birthdays.actualEarnings)})`,
    `• סה״כ פעילויות בחודש: ${stats.totalActive} (בוצעו: ${stats.completedCount} · מתוכננות: ${stats.plannedCount})`,
    ``,
    `💰 *סיכום כספי כולל:*`,
    `• הכנסה בפועל (בוצע): ${formatShekels(stats.earnedActual)}`,
    `• צפי מתוכנן (מתוכנן): ${formatShekels(stats.expectedPlanned)}`,
    `• סה״כ כלל רווחי החודש: ${formatShekels(stats.totalProjected)}`,
  ].join('\n');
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
    const kgName = kg ? `${kg.name} (${kg.type})` : 'מקום לא ידוע';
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
    const noteLine = s.notes ? `\n   הערה: ${s.notes}` : '';

    return `${idx + 1}. ⏰ *${s.startTime}–${s.endTime}* | *${kgName}*${priceText}\n   🐾 חיה: ${animals} (${statusLabel})\n   📞 ${phone}${contact}${noteLine}`;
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
