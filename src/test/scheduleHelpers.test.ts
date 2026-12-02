import { describe, expect, it } from 'vitest';
import { DEFAULT_ANIMALS, DEFAULT_BUSINESS_PROFILE, DEFAULT_KINDERGARTENS } from '../data/initialData';
import { ActivitySession, Animal, Kindergarten } from '../types';
import {
  buildDailyReportText,
  buildMonthGrid,
  buildMonthSyncCandidates,
  computeDurationMinutes,
  formatDurationHebrew,
  getKindergartenAnimalHistory,
  getRemainingWeekdaysInMonth,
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
});
