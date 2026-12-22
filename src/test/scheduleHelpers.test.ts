import { describe, expect, it } from 'vitest';
import { DEFAULT_ANIMALS, DEFAULT_BUSINESS_PROFILE, DEFAULT_KINDERGARTENS } from '../data/initialData';
import { ActivitySession, Animal, Kindergarten } from '../types';
import {
  buildDailyPlaceSummaries,
  buildDailyReportText,
  buildMonthlySummaryText,
  buildMonthGrid,
  buildMonthSyncCandidates,
  buildWhatsAppPhone,
  computeDurationMinutes,
  computeMonthlyKindergartenSummaries,
  computeMonthlySummaryStats,
  formatDurationHebrew,
  formatFullDateDDMMYYYY,
  formatHebrewGroupsCount,
  formatShekels,
  formatShortDateDDMM,
  getEffectiveGroups,
  getKindergartenAnimalHistory,
  getMissingGroupsInfo,
  getRemainingWeekdaysInMonth,
  getSessionDisplayLabel,
  getSessionGroupsBreakdown,
  getSessionPrice,
  getYearMonth,
  parseIsoDate,
  sanitizePhoneForTel,
  shiftYearMonth,
  sortSessionsByTime,
} from '../utils/scheduleHelpers';

const animalsMap: Record<string, Animal> = Object.fromEntries(
  DEFAULT_ANIMALS.map((a) => [a.id, a])
);
const kindergartensMap: Record<string, Kindergarten> = Object.fromEntries(
  DEFAULT_KINDERGARTENS.map((k) => [k.id, k])
);

describe('Schedule Helpers — Unit & Functional QA', () => {
  it('builds a valid Sunday-to-Saturday RTL month grid including leap-year February', () => {
    const dec2026 = buildMonthGrid('2026-12');
    expect(dec2026.length % 7).toBe(0);
    expect(dec2026[0].dayOfWeek).toBe(0); // Sunday
    expect(dec2026[dec2026.length - 1].dayOfWeek).toBe(6); // Saturday
    expect(dec2026.filter((c) => c.isCurrentMonth)).toHaveLength(31);

    const feb2024 = buildMonthGrid('2024-02');
    expect(feb2024.filter((c) => c.isCurrentMonth)).toHaveLength(29);
  });

  it('shifts months cleanly across year boundaries', () => {
    expect(shiftYearMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftYearMonth('2026-01', -1)).toBe('2025-12');
  });

  it('computes minute-exact durations and Hebrew duration labels', () => {
    expect(computeDurationMinutes('09:15', '10:00')).toBe(45);
    expect(computeDurationMinutes('10:05', '11:35')).toBe(90);
    expect(computeDurationMinutes('12:00', '11:00')).toBe(0);
    expect(formatDurationHebrew(45)).toBe('45 דק׳');
    expect(formatDurationHebrew(60)).toBe('שעה');
    expect(formatDurationHebrew(90)).toBe('1 ש׳ 30 דק׳');
  });

  it('sorts multiple kindergartens on the same day chronologically to the minute', () => {
    const sessions: ActivitySession[] = [
      {
        id: '2',
        date: '2026-12-06',
        startTime: '10:15',
        endTime: '11:00',
        kindergartenId: 'kg-hadas',
        animalsBrought: [],
        status: 'מתוכנן',
      },
      {
        id: '1',
        date: '2026-12-06',
        startTime: '09:05',
        endTime: '09:50',
        kindergartenId: 'kg-smadar',
        animalsBrought: [],
        status: 'מתוכנן',
      },
    ];
    const sorted = sortSessionsByTime(sessions);
    expect(sorted.map((s) => s.id)).toEqual(['1', '2']);
  });

  it('tracks previous animal brought to גן סמדר and ignores cancelled visits', () => {
    const sessions: ActivitySession[] = [
      {
        id: 's1',
        date: '2026-11-29',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-smadar',
        animalsBrought: ['ani-rabbit'],
        status: 'בוצע',
      },
      {
        id: 's2-cancelled',
        date: '2026-12-01',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-smadar',
        animalsBrought: ['ani-guinea'],
        status: 'בוטל',
      },
      {
        id: 's3-upcoming',
        date: '2026-12-06',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-smadar',
        animalsBrought: [],
        status: 'מתוכנן',
      },
    ];

    const history = getKindergartenAnimalHistory(
      'kg-smadar',
      sessions,
      animalsMap,
      '2026-12-06',
      's3-upcoming'
    );

    expect(history.lastVisit).not.toBeNull();
    expect(history.lastVisit?.animalNames).toEqual(['ארנבת']);
    expect(history.lastVisit?.date).toBe('2026-11-29');
    expect(history.lastBroughtDateByAnimal['ani-guinea']).toBeUndefined();
  });

  it('syncs a full month to the next month preserving weekdays, exact minutes, and prior animal reminders while excluding one-off birthdays by default', () => {
    const birthdayKg: Kindergarten = {
      id: 'kg-bday',
      name: 'יום הולדת נועה',
      type: 'יום הולדת',
      contactName: 'אמא של נועה',
      phone: '050-1112233',
    };
    const extendedKgs = { ...kindergartensMap, 'kg-bday': birthdayKg };

    const decSessions: ActivitySession[] = [
      {
        id: 'dec-sun1-a',
        date: '2026-12-06',
        startTime: '09:10',
        endTime: '09:55',
        kindergartenId: 'kg-smadar',
        animalsBrought: ['ani-rabbit'],
        status: 'בוצע',
      },
      {
        id: 'dec-sun1-b',
        date: '2026-12-06',
        startTime: '10:20',
        endTime: '11:05',
        kindergartenId: 'kg-hadas',
        animalsBrought: ['ani-tortoise'],
        status: 'בוצע',
      },
      {
        id: 'dec-fri-bday',
        date: '2026-12-11',
        startTime: '16:30',
        endTime: '18:00',
        kindergartenId: 'kg-bday',
        animalsBrought: ['ani-parrot'],
        status: 'בוצע',
      },
    ];

    const candidatesNoBday = buildMonthSyncCandidates(
      decSessions,
      extendedKgs,
      animalsMap,
      '2026-12',
      '2027-01',
      false
    );

    expect(candidatesNoBday.length).toBeGreaterThanOrEqual(8);
    expect(candidatesNoBday.some((c) => c.kindergartenId === 'kg-bday')).toBe(false);

    const firstSmadarJan = candidatesNoBday.find((c) => c.kindergartenId === 'kg-smadar');
    expect(firstSmadarJan).toBeDefined();
    expect(firstSmadarJan?.startTime).toBe('09:10');
    expect(firstSmadarJan?.endTime).toBe('09:55');
    expect(firstSmadarJan?.previousAnimalNames).toEqual(['ארנבת']);

    const candidatesWithBday = buildMonthSyncCandidates(
      decSessions,
      extendedKgs,
      animalsMap,
      '2026-12',
      '2027-01',
      true
    );
    expect(candidatesWithBday.some((c) => c.kindergartenId === 'kg-bday')).toBe(true);
  });

  it('finds all remaining matching weekdays in a month for weekly recurring placement', () => {
    const remainingSundays = getRemainingWeekdaysInMonth('2026-12-06');
    expect(remainingSundays).toEqual([
      '2026-12-06',
      '2026-12-13',
      '2026-12-20',
      '2026-12-27',
    ]);
  });

  it('generates a complete End-of-Day report with times, kindergarten names, phones, and animals', () => {
    const daySessions: ActivitySession[] = [
      {
        id: 'r1',
        date: '2026-12-06',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-smadar',
        animalsBrought: ['ani-rabbit'],
        status: 'בוצע',
      },
      {
        id: 'r2',
        date: '2026-12-06',
        startTime: '10:15',
        endTime: '11:00',
        kindergartenId: 'kg-hadas',
        animalsBrought: ['ani-guinea'],
        status: 'בוצע',
      },
    ];

    const text = buildDailyReportText(
      '2026-12-06',
      daySessions,
      kindergartensMap,
      animalsMap,
      DEFAULT_BUSINESS_PROFILE
    );

    expect(text).toContain('ממלכת החיות של גאולה');
    expect(text).toContain('050-6030039');
    expect(text).toContain('09:00–09:45');
    expect(text).toContain('גן סמדר');
    expect(text).toContain('052-4189021');
    expect(text).toContain('ארנבת');
    expect(text).toContain('10:15–11:00');
    expect(text).toContain('מעון הדס');
    expect(text).toContain('שרקן');
    expect(text).toContain('סה״כ פעילויות: 2');
  });

  it('computes End-of-Month counts for activations, classes, birthdays and actual vs projected earnings', () => {
    const monthSessions: ActivitySession[] = [
      {
        id: 'm1',
        date: '2026-12-06',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-smadar',
        animalsBrought: ['ani-rabbit'],
        status: 'בוצע',
        price: 350,
      },
      {
        id: 'm2',
        date: '2026-12-08',
        startTime: '16:30',
        endTime: '17:15',
        kindergartenId: 'kg-hug-matnas',
        animalsBrought: ['ani-parrot'],
        status: 'בוצע',
        price: 450,
      },
      {
        id: 'm3',
        date: '2026-12-11',
        startTime: '14:30',
        endTime: '16:00',
        kindergartenId: 'kg-bday-noa',
        animalsBrought: ['ani-dragon'],
        status: 'מתוכנן',
        price: 1200,
      },
      {
        id: 'm4-cancelled',
        date: '2026-12-12',
        startTime: '10:00',
        endTime: '11:00',
        kindergartenId: 'kg-hadas',
        animalsBrought: [],
        status: 'בוטל',
        price: 400,
      },
    ];

    const stats = computeMonthlySummaryStats(
      monthSessions,
      kindergartensMap,
      '2026-12'
    );

    expect(stats.totalActive).toBe(3);
    expect(stats.activationsCount).toBe(1);
    expect(stats.classesCount).toBe(1);
    expect(stats.birthdaysCount).toBe(1);
    expect(stats.completedCount).toBe(2);
    expect(stats.plannedCount).toBe(1);
    expect(stats.earnedActual).toBe(800);
    expect(stats.expectedPlanned).toBe(1200);
    expect(stats.totalProjected).toBe(2000);
    expect(stats.earnedByGroup).toEqual({
      activations: 350,
      classes: 450,
      birthdays: 0,
    });

    const summaryText = buildMonthlySummaryText(
      '2026-12',
      stats,
      DEFAULT_BUSINESS_PROFILE
    );
    expect(summaryText).toContain('חוגים: 1');
    expect(summaryText).toContain('ימי הולדת: 1');
    expect(summaryText).toContain(formatShekels(800));
    expect(summaryText).toContain(formatShekels(2000));
  });

  it('defaults a single-group kindergarten to its own name and separates prices & animal history across multiple groups', () => {
    const singleKg = kindergartensMap['kg-smadar'];
    const singleGroups = getEffectiveGroups(singleKg);
    expect(singleGroups).toHaveLength(1);
    expect(singleGroups[0].name).toBe('גן סמדר');

    const tamarKg: Kindergarten = {
      id: 'kg-tamar',
      name: 'גן תמר',
      type: 'גן ילדים',
      contactName: 'תמר',
      phone: '050-2223344',
      defaultPrice: 180,
      groups: [
        { id: 'grp-tamar-a', name: 'גן תמר קבוצה א גיל 6', price: 180 },
        { id: 'grp-tamar-b', name: 'קבוצה ב גיל 4', price: 200 },
      ],
    };

    const sessions: ActivitySession[] = [
      {
        id: 't1',
        date: '2026-12-03',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-tamar',
        groupId: 'grp-tamar-a',
        groupName: 'גן תמר קבוצה א גיל 6',
        animalsBrought: ['ani-rabbit'],
        status: 'בוצע',
      },
      {
        id: 't2',
        date: '2026-12-10',
        startTime: '09:00',
        endTime: '09:45',
        kindergartenId: 'kg-tamar',
        groupId: 'grp-tamar-a',
        groupName: 'גן תמר קבוצה א גיל 6',
        animalsBrought: ['ani-tortoise'],
        status: 'מתוכנן',
      },
      {
        id: 't3',
        date: '2026-12-10',
        startTime: '10:00',
        endTime: '10:45',
        kindergartenId: 'kg-tamar',
        groupId: 'grp-tamar-b',
        groupName: 'קבוצה ב גיל 4',
        animalsBrought: ['ani-parrot'],
        status: 'בוצע',
      },
    ];

    expect(getSessionDisplayLabel(sessions[0], tamarKg)).toBe('גן תמר');
    expect(getSessionDisplayLabel(sessions[2], tamarKg)).toBe('גן תמר');
    expect(getSessionPrice(sessions[0], tamarKg)).toBe(180);
    expect(getSessionPrice(sessions[2], tamarKg)).toBe(200);

    // Group A history lists ALL brought animals chronologically (oldest first -> newest last) and excludes Group B
    const historyA = getKindergartenAnimalHistory(
      'kg-tamar',
      sessions,
      animalsMap,
      undefined,
      undefined,
      'grp-tamar-a',
      tamarKg
    );
    expect(historyA.broughtAnimals.map((a) => a.name)).toEqual(['ארנבת', 'צב יבשה']);
    expect(
      historyA.broughtEntries.map((e) => ({
        date: e.date,
        name: e.name,
        isLastVisit: e.isLastVisit,
      }))
    ).toEqual([
      { date: '2026-12-03', name: 'ארנבת', isLastVisit: false },
      { date: '2026-12-10', name: 'צב יבשה', isLastVisit: true },
    ]);

    const historyB = getKindergartenAnimalHistory(
      'kg-tamar',
      sessions,
      animalsMap,
      undefined,
      undefined,
      'grp-tamar-b',
      tamarKg
    );
    expect(historyB.broughtAnimals.map((a) => a.name)).toEqual(['תוכי']);

    // Monthly kindergarten summary shows separate totals per group inside one kindergarten unit
    const kgMap = { ...kindergartensMap, 'kg-tamar': tamarKg };
    const kgSummaries = computeMonthlyKindergartenSummaries(sessions, kgMap, '2026-12');
    expect(kgSummaries).toHaveLength(1);
    expect(kgSummaries[0].kindergartenName).toBe('גן תמר');
    expect(kgSummaries[0].totalEarnings).toBe(560);
    expect(kgSummaries[0].groups).toHaveLength(2);
    expect(kgSummaries[0].groups.find((g) => g.groupId === 'grp-tamar-a')?.totalEarnings).toBe(360);
    expect(kgSummaries[0].groups.find((g) => g.groupId === 'grp-tamar-b')?.totalEarnings).toBe(200);
  });

  it('reconciles multi-group session pricing (180+180+200=560), shows "(3 קבוצות)" & "(2 קבוצות)" labels across day summaries, and splits earnings per group', () => {
    const hanaKg: Kindergarten = {
      id: 'kg-hana',
      name: 'גן חנה',
      type: 'מעון',
      contactName: 'חנה',
      phone: '054-7011236',
      defaultPrice: 180,
      groups: [
        { id: 'grp-h1', name: 'גן חנה גיל שנה', price: 180 },
        { id: 'grp-h2', name: 'גן חנה גיל שנתיים', price: 180 },
        { id: 'grp-h3', name: 'גן חנה גיל 3', price: 200 },
      ],
    };
    const tamarKg: Kindergarten = {
      id: 'kg-tamar2',
      name: 'גן תמר',
      type: 'גן ילדים',
      contactName: 'תמר',
      phone: '050-1112222',
      defaultPrice: 180,
      groups: [
        { id: 'grp-t1', name: 'קבוצה א', price: 180 },
        { id: 'grp-t2', name: 'קבוצה ב', price: 200 },
      ],
    };

    const hanaSession: ActivitySession = {
      id: 's-hana',
      date: '2026-12-22',
      startTime: '09:00',
      endTime: '11:30',
      kindergartenId: 'kg-hana',
      groupIds: ['grp-h1', 'grp-h2', 'grp-h3'],
      groupNames: ['גן חנה גיל שנה', 'גן חנה גיל שנתיים', 'גן חנה גיל 3'],
      animalsBrought: ['ani-rabbit'],
      status: 'בוצע',
    };

    const tamarSessions: ActivitySession[] = [
      {
        id: 's-t1',
        date: '2026-12-22',
        startTime: '12:00',
        endTime: '12:45',
        kindergartenId: 'kg-tamar2',
        groupId: 'grp-t1',
        groupName: 'קבוצה א',
        animalsBrought: [],
        status: 'מתוכנן',
      },
      {
        id: 's-t2',
        date: '2026-12-22',
        startTime: '12:45',
        endTime: '13:30',
        kindergartenId: 'kg-tamar2',
        groupId: 'grp-t2',
        groupName: 'קבוצה ב',
        animalsBrought: [],
        status: 'מתוכנן',
      },
    ];

    const extendedMap = {
      ...kindergartensMap,
      'kg-hana': hanaKg,
      'kg-tamar2': tamarKg,
    };

    expect(formatHebrewGroupsCount(1)).toBe('קבוצה אחת');
    expect(formatHebrewGroupsCount(3)).toBe('3 קבוצות');
    expect(getSessionPrice(hanaSession, hanaKg)).toBe(560);
    expect(getSessionDisplayLabel(hanaSession, hanaKg)).toBe('גן חנה (3 קבוצות)');

    const breakdown = getSessionGroupsBreakdown(hanaSession, hanaKg);
    expect(breakdown.map((b) => b.price)).toEqual([180, 180, 200]);

    const placeSummaries = buildDailyPlaceSummaries(
      [hanaSession, ...tamarSessions],
      extendedMap
    );
    expect(placeSummaries.map((p) => p.label)).toEqual([
      'גן חנה (3 קבוצות)',
      'גן תמר (2 קבוצות)',
    ]);
    expect(placeSummaries[0].totalPrice).toBe(560);
    expect(placeSummaries[1].totalPrice).toBe(380);

    const monthKgSummaries = computeMonthlyKindergartenSummaries(
      [hanaSession],
      extendedMap,
      '2026-12'
    );
    expect(monthKgSummaries).toHaveLength(1);
    expect(monthKgSummaries[0].totalEarnings).toBe(560);
    expect(monthKgSummaries[0].actualEarnings).toBe(560);
    expect(monthKgSummaries[0].groups).toHaveLength(3);
    expect(monthKgSummaries[0].groups.map((g) => g.totalEarnings)).toEqual([180, 180, 200]);
  });

  it('always displays kindergarten.name (never group 1 name), sums all 3 groups of גן חני (3×180=540 ₪) when marked בוצע, and detects missing groups on single-group legacy sessions', () => {
    const haniKg: Kindergarten = {
      id: 'kg-hani',
      name: 'גן חני',
      type: 'מעון',
      contactName: 'חני',
      phone: '050-9998877',
      defaultPrice: 180,
      groups: [
        { id: 'grp-hn1', name: 'גן חני גיל שנה', price: 180 },
        { id: 'grp-hn2', name: 'גן חני גיל שנתיים', price: 180 },
        { id: 'grp-hn3', name: 'גן חני גיל 3', price: 180 },
      ],
    };
    const haniMap = { ...kindergartensMap, 'kg-hani': haniKg };

    const singleGroupLegacy: ActivitySession = {
      id: 's-hn-legacy',
      date: '2026-12-15',
      startTime: '09:00',
      endTime: '09:45',
      kindergartenId: 'kg-hani',
      groupId: 'grp-hn1',
      groupName: 'גן חני גיל שנה',
      animalsBrought: ['ani-rabbit'],
      status: 'מתוכנן',
      price: 180,
    };

    // Must ALWAYS display 'גן חני', NEVER 'גן חני גיל שנה'
    expect(getSessionDisplayLabel(singleGroupLegacy, haniKg)).toBe('גן חני');
    expect(buildDailyPlaceSummaries([singleGroupLegacy], haniMap).map((p) => p.label)).toEqual([
      'גן חני',
    ]);

    const missing = getMissingGroupsInfo(singleGroupLegacy, [singleGroupLegacy], haniKg);
    expect(missing).not.toBeNull();
    expect(missing?.selectedCount).toBe(1);
    expect(missing?.missingCount).toBe(2);
    expect(missing?.allGroupsSum).toBe(540);

    // Full 3-group completed session sums 540 ₪ into earnedActual
    const fullHaniSession: ActivitySession = {
      id: 's-hn-full',
      date: '2026-12-15',
      startTime: '09:00',
      endTime: '11:15',
      kindergartenId: 'kg-hani',
      groupIds: ['grp-hn1', 'grp-hn2', 'grp-hn3'],
      groupNames: ['גן חני גיל שנה', 'גן חני גיל שנתיים', 'גן חני גיל 3'],
      animalsBrought: ['ani-rabbit'],
      status: 'בוצע',
      price: 540,
    };

    expect(getSessionDisplayLabel(fullHaniSession, haniKg)).toBe('גן חני (3 קבוצות)');
    expect(buildDailyPlaceSummaries([fullHaniSession], haniMap).map((p) => p.label)).toEqual([
      'גן חני (3 קבוצות)',
    ]);
    expect(getMissingGroupsInfo(fullHaniSession, [fullHaniSession], haniKg)).toBeNull();

    const stats = computeMonthlySummaryStats([fullHaniSession], haniMap, '2026-12');
    expect(stats.earnedActual).toBe(540);
    expect(stats.totalProjected).toBe(540);

    const kgSums = computeMonthlyKindergartenSummaries([fullHaniSession], haniMap, '2026-12');
    expect(kgSums[0].actualEarnings).toBe(540);
    expect(kgSums[0].groups.map((g) => g.actualEarnings)).toEqual([180, 180, 180]);

    // Split same-day sessions must NOT trigger missing-groups warning
    const splitA: ActivitySession = { ...singleGroupLegacy, id: 'sp-a' };
    const splitB: ActivitySession = {
      ...singleGroupLegacy,
      id: 'sp-b',
      startTime: '10:00',
      endTime: '10:45',
      groupId: 'grp-hn2',
      groupName: 'גן חני גיל שנתיים',
    };
    expect(getMissingGroupsInfo(splitA, [splitA, splitB], haniKg)).toBeNull();
  });

  it('sanitizes tel: & WhatsApp phone links, handles malformed dates safely, and reconciles discounted multi-group totals without rounding drift', () => {
    expect(sanitizePhoneForTel('050-6030039')).toBe('050-6030039');
    expect(sanitizePhoneForTel('050-1234567;alert(1)')).toBe('050-12345671');
    expect(sanitizePhoneForTel('javascript:alert(1)')).toBe('1');
    expect(sanitizePhoneForTel('')).toBe('');

    expect(buildWhatsAppPhone('050-6030039')).toBe('972506030039');
    expect(buildWhatsAppPhone('123')).toBe('');
    expect(buildWhatsAppPhone('abc')).toBe('');

    expect(formatShortDateDDMM('')).toBe('');
    expect(formatShortDateDDMM('bad')).toBe('');
    expect(formatFullDateDDMMYYYY('')).toBe('');
    expect(getYearMonth('bad')).toBe('');
    expect(parseIsoDate('invalid') instanceof Date).toBe(true);

    const discKg: Kindergarten = {
      id: 'kg-disc',
      name: 'גן דקלה',
      type: 'גן ילדים',
      contactName: 'דקלה',
      phone: '050-1112233',
      groups: [
        { id: 'd1', name: 'קבוצה 1', price: 180 },
        { id: 'd2', name: 'קבוצה 2', price: 180 },
        { id: 'd3', name: 'קבוצה 3', price: 180 },
      ],
    };
    const discounted: ActivitySession = {
      id: 's-disc',
      date: '2026-12-10',
      startTime: '09:00',
      endTime: '11:00',
      kindergartenId: 'kg-disc',
      groupIds: ['d1', 'd2', 'd3'],
      animalsBrought: [],
      status: 'בוצע',
      price: 500,
    };
    const breakdown = getSessionGroupsBreakdown(discounted, discKg);
    const sum = breakdown.reduce((acc, b) => acc + b.price, 0);
    expect(sum).toBe(500);
  });

  it('continues biweekly (שבוע כן שבוע לא) rotations across 5-week months and month boundaries even when one date has 2 sessions', () => {
    const kgs: Record<string, Kindergarten> = {
      'kg-bereshit': {
        id: 'kg-bereshit',
        name: 'מעון בראשית שדרות',
        type: 'מעון',
        contactName: 'בראשית',
        phone: '050-1111111',
      },
      'kg-kalaniot': {
        id: 'kg-kalaniot',
        name: 'מעון כלניות שדרות',
        type: 'מעון',
        contactName: 'כלניות',
        phone: '050-2222222',
      },
      'kg-neot': {
        id: 'kg-neot',
        name: 'מעון נאות מרים',
        type: 'מעון',
        contactName: 'מרים',
        phone: '050-3333333',
      },
      'kg-tzlil': {
        id: 'kg-tzlil',
        name: 'מעון צליל שדרות',
        type: 'מעון',
        contactName: 'צליל',
        phone: '050-4444444',
      },
      'kg-story': {
        id: 'kg-story',
        name: 'סיפור מתוק שדרות',
        type: 'מעון',
        contactName: 'סיפור',
        phone: '050-5555555',
      },
      'kg-park': {
        id: 'kg-park',
        name: 'מעון שדרות בפארק',
        type: 'מעון',
        contactName: 'פארק',
        phone: '050-6666666',
      },
      'kg-club': {
        id: 'kg-club',
        name: 'חוגים צהריים שדרות',
        type: 'חוג',
        contactName: 'רכזת',
        phone: '050-7777777',
      },
      'kg-bday-violetta': {
        id: 'kg-bday-violetta',
        name: 'יום הולדת ויולטה',
        type: 'יום הולדת',
        contactName: 'אמא',
        phone: '050-8888888',
      },
    };

    const decSessions: ActivitySession[] = [
      // Sundays (Dec 2026 has 4 Sundays): בראשית, כלניות, בראשית, כלניות (2 sessions + 1 birthday!)
      { id: 's1', date: '2026-12-06', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-bereshit', animalsBrought: [], status: 'בוצע' },
      { id: 's2', date: '2026-12-13', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-kalaniot', animalsBrought: [], status: 'בוצע' },
      { id: 's3', date: '2026-12-20', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-bereshit', animalsBrought: [], status: 'בוצע' },
      { id: 's4a', date: '2026-12-27', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-kalaniot', animalsBrought: [], status: 'בוצע' },
      { id: 's4b', date: '2026-12-27', startTime: '11:00', endTime: '12:30', kindergartenId: 'kg-kalaniot', animalsBrought: [], status: 'בוצע' },
      { id: 's4-bday', date: '2026-12-27', startTime: '16:00', endTime: '17:30', kindergartenId: 'kg-bday-violetta', animalsBrought: [], status: 'בוצע' },

      // Tuesdays (Dec 2026 has 5 Tuesdays): נאות מרים, צליל, נאות מרים, צליל, נאות מרים
      { id: 't1', date: '2026-12-01', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-neot', animalsBrought: [], status: 'בוצע' },
      { id: 't2', date: '2026-12-08', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-tzlil', animalsBrought: [], status: 'בוצע' },
      { id: 't3', date: '2026-12-15', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-neot', animalsBrought: [], status: 'בוצע' },
      { id: 't4', date: '2026-12-22', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-tzlil', animalsBrought: [], status: 'בוצע' },
      { id: 't5', date: '2026-12-29', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-neot', animalsBrought: [], status: 'בוצע' },

      // Mondays (Dec 2026 has 4 Mondays): biweekly סיפור/פארק + חוגים started on week 2
      { id: 'm1', date: '2026-12-07', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-story', animalsBrought: [], status: 'בוצע' },
      { id: 'm2a', date: '2026-12-14', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-park', animalsBrought: [], status: 'בוצע' },
      { id: 'm2b', date: '2026-12-14', startTime: '15:00', endTime: '16:00', kindergartenId: 'kg-club', animalsBrought: [], status: 'בוצע' },
      { id: 'm3a', date: '2026-12-21', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-story', animalsBrought: [], status: 'בוצע' },
      { id: 'm3b', date: '2026-12-21', startTime: '15:00', endTime: '16:00', kindergartenId: 'kg-club', animalsBrought: [], status: 'בוצע' },
      { id: 'm4a', date: '2026-12-28', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-park', animalsBrought: [], status: 'בוצע' },
      { id: 'm4b', date: '2026-12-28', startTime: '15:00', endTime: '16:00', kindergartenId: 'kg-club', animalsBrought: [], status: 'בוצע' },
    ];

    // Sync Dec 2026 -> Jan 2027
    const janCandidates = buildMonthSyncCandidates(
      decSessions,
      kgs,
      animalsMap,
      '2026-12',
      '2027-01',
      false
    );
    const byDate = (list: typeof janCandidates, d: string) =>
      list.filter((c) => c.targetDate === d).map((c) => c.kindergartenId);

    // Sundays in Jan 2027 (5 Sundays): MUST alternate cleanly, 31/01 MUST be בראשית (NOT כלניות!)
    expect(byDate(janCandidates, '2027-01-03')).toEqual(['kg-bereshit']);
    expect(byDate(janCandidates, '2027-01-10')).toEqual(['kg-kalaniot']);
    expect(byDate(janCandidates, '2027-01-17')).toEqual(['kg-bereshit']);
    expect(byDate(janCandidates, '2027-01-24')).toEqual(['kg-kalaniot', 'kg-kalaniot']);
    expect(byDate(janCandidates, '2027-01-31')).toEqual(['kg-bereshit']);

    // Tuesdays in Jan 2027: since 29/12 was נאות מרים, 05/01 MUST be צליל!
    expect(byDate(janCandidates, '2027-01-05')).toEqual(['kg-tzlil']);
    expect(byDate(janCandidates, '2027-01-12')).toEqual(['kg-neot']);
    expect(byDate(janCandidates, '2027-01-19')).toEqual(['kg-tzlil']);
    expect(byDate(janCandidates, '2027-01-26')).toEqual(['kg-neot']);

    // Mondays in Jan 2027: biweekly rotation preserved alongside weekly חוגים (weeks 2-4)
    expect(byDate(janCandidates, '2027-01-04')).toEqual(['kg-story']);
    expect(byDate(janCandidates, '2027-01-11')).toEqual(['kg-park', 'kg-club']);
    expect(byDate(janCandidates, '2027-01-18')).toEqual(['kg-story', 'kg-club']);
    expect(byDate(janCandidates, '2027-01-25')).toEqual(['kg-park', 'kg-club']);

    // Chain sync Jan 2027 (5 Sundays, ending on בראשית 31/01) -> Feb 2027 (4 Sundays):
    // 07/02 MUST be כלניות (NOT בראשית!)
    const janSessions: ActivitySession[] = janCandidates.map((c, idx) => ({
      id: `jan-${idx}`,
      date: c.targetDate,
      startTime: c.startTime,
      endTime: c.endTime,
      kindergartenId: c.kindergartenId,
      animalsBrought: [],
      status: 'מתוכנן',
    }));
    const febCandidates = buildMonthSyncCandidates(
      [...decSessions, ...janSessions],
      kgs,
      animalsMap,
      '2027-01',
      '2027-02',
      false
    );
    expect(byDate(febCandidates, '2027-02-07')).toEqual(['kg-kalaniot', 'kg-kalaniot']);
    expect(byDate(febCandidates, '2027-02-14')).toEqual(['kg-bereshit']);
    expect(byDate(febCandidates, '2027-02-21')).toEqual(['kg-kalaniot', 'kg-kalaniot']);
    expect(byDate(febCandidates, '2027-02-28')).toEqual(['kg-bereshit']);
  });

  it('deduplicates accidental identical duplicate sessions during month sync without losing distinct groups or time slots', () => {
    const kgs: Record<string, Kindergarten> = {
      'kg-kalaniot': {
        id: 'kg-kalaniot',
        name: 'מעון כלניות שדרות',
        type: 'מעון',
        contactName: 'כלניות',
        phone: '050-2222222',
      },
      'kg-multi': {
        id: 'kg-multi',
        name: 'מעון שתי קבוצות',
        type: 'מעון',
        contactName: 'רכזת',
        phone: '050-3333333',
        groups: [
          { id: 'g1', name: 'קבוצה 1', price: 180 },
          { id: 'g2', name: 'קבוצה 2', price: 200 },
        ],
      },
    };
    const decSessions: ActivitySession[] = [
      // Accidental exact duplicate on 2026-12-27 (same time, same single group)
      { id: 'dup-1', date: '2026-12-27', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-kalaniot', animalsBrought: [], status: 'בוצע' },
      { id: 'dup-2', date: '2026-12-27', startTime: '09:30', endTime: '11:00', kindergartenId: 'kg-kalaniot', animalsBrought: [], status: 'בוצע' },
      // Legitimate two distinct groups at the same time
      { id: 'leg-1', date: '2026-12-28', startTime: '09:00', endTime: '10:00', kindergartenId: 'kg-multi', groupId: 'g1', animalsBrought: [], status: 'בוצע' },
      { id: 'leg-2', date: '2026-12-28', startTime: '09:00', endTime: '10:00', kindergartenId: 'kg-multi', groupId: 'g2', animalsBrought: [], status: 'בוצע' },
    ];
    const janCandidates = buildMonthSyncCandidates(
      decSessions,
      kgs,
      animalsMap,
      '2026-12',
      '2027-01',
      false
    );
    const jan24Kalaniot = janCandidates.filter(
      (c) => c.targetDate === '2027-01-24' && c.kindergartenId === 'kg-kalaniot'
    );
    const jan25Multi = janCandidates.filter(
      (c) => c.targetDate === '2027-01-25' && c.kindergartenId === 'kg-multi'
    );
    expect(jan24Kalaniot).toHaveLength(1);
    expect(jan25Multi).toHaveLength(2);
  });
});
