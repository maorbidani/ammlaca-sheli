import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  FileText,
  MapPin,
  PawPrint,
  Phone,
  Plus,
} from 'lucide-react';
import { ActivitySession, Animal, Kindergarten } from '../types';
import {
  buildDailyPlaceSummaries,
  computeDurationMinutes,
  formatDurationHebrew,
  formatFullDateDDMMYYYY,
  formatIsoDate,
  formatShekels,
  formatShortDateDDMM,
  getKindergartenAnimalHistory,
  getMissingGroupsInfo,
  getSessionDisplayLabel,
  getSessionGroup,
  getSessionGroupsBreakdown,
  getSessionPrice,
  HEBREW_DAYS_FULL,
  parseIsoDate,
  sanitizePhoneForTel,
  sortSessionsByTime,
} from '../utils/scheduleHelpers';
import { getActivityTypeTheme } from '../utils/themeColors';

interface WeeklyScheduleViewProps {
  selectedDate: string;
  todayIso: string;
  sessions: ActivitySession[];
  kindergartensMap: Record<string, Kindergarten>;
  animalsMap: Record<string, Animal>;
  onSelectDate: (dateIso: string) => void;
  onAddActivity: (dateIso: string) => void;
  onEditActivity: (session: ActivitySession) => void;
  onToggleStatus: (session: ActivitySession) => void;
  onIncludeAllGroups?: (session: ActivitySession) => void;
  onOpenDailyView: (dateIso: string) => void;
  onOpenDailyReport: (dateIso: string) => void;
}

export function WeeklyScheduleView({
  selectedDate,
  todayIso,
  sessions,
  kindergartensMap,
  animalsMap,
  onSelectDate,
  onAddActivity,
  onEditActivity,
  onToggleStatus,
  onIncludeAllGroups,
  onOpenDailyView,
  onOpenDailyReport,
}: WeeklyScheduleViewProps) {
  const anchorDt = parseIsoDate(selectedDate);
  const dow = anchorDt.getDay();

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(anchorDt);
    dt.setDate(anchorDt.getDate() - dow + i);
    const iso = formatIsoDate(dt);
    return {
      iso,
      dayIndex: dt.getDay(),
      dayName: HEBREW_DAYS_FULL[dt.getDay()],
      shortDate: formatShortDateDDMM(iso),
    };
  });

  const weekStartIso = weekDays[0].iso;
  const weekEndIso = weekDays[6].iso;

  const weekSessions = sessions.filter(
    (s) => s.date >= weekStartIso && s.date <= weekEndIso && s.status !== 'בוטל'
  );
  const completedCount = weekSessions.filter((s) => s.status === 'בוצע').length;
  const totalMinutes = weekSessions.reduce(
    (sum, s) => sum + computeDurationMinutes(s.startTime, s.endTime),
    0
  );

  const shiftWeek = (daysDelta: number) => {
    const dt = parseIsoDate(selectedDate);
    dt.setDate(dt.getDate() + daysDelta);
    onSelectDate(formatIsoDate(dt));
  };

  return (
    <div className="space-y-6">
      {/* Header & Week Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-[#111C16]">
            תצוגה שבועית
          </h1>
          <p className="text-sm text-[#3F4D44] tabular-nums">
            שבוע {formatFullDateDDMMYYYY(weekStartIso)} –{' '}
            {formatFullDateDDMMYYYY(weekEndIso)} · {weekSessions.length} פעילויות ·{' '}
            {completedCount} הושלמו · {formatDurationHebrew(totalMinutes) || '0 דק׳'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-white border border-[#CBD5CE] rounded-xl p-1 shadow-xs">
            <button
              type="button"
              aria-label="שבוע קודם"
              onClick={() => shiftWeek(-7)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(todayIso)}
              className="px-3.5 py-2 min-h-[40px] text-sm font-semibold text-[#0F764A] hover:bg-[#ECFDF5] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              השבוע הנוכחי
            </button>
            <button
              type="button"
              aria-label="שבוע הבא"
              onClick={() => shiftWeek(7)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddActivity(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>פעילות חדשה</span>
          </button>
        </div>
      </div>

      {/* Accessible Legend by Type (Text + Color) */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#3F4D44] bg-white border border-[#CBD5CE] rounded-xl px-4 py-2.5">
        <span className="font-semibold text-[#111C16]">מקרא מסגרות:</span>
        {(['גן ילדים', 'מעון', 'משפחתון', 'חוג', 'יום הולדת', 'קייטנה'] as const).map(
          (type) => {
            const theme = getActivityTypeTheme(type);
            return (
              <span
                key={type}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border ${theme.surface} ${theme.border} ${theme.text} font-medium`}
              >
                <span className={`w-2 h-2 rounded-xs ${theme.accentBar}`} aria-hidden="true" />
                <span>{type}</span>
              </span>
            );
          }
        )}
      </div>

      {/* 7-Day Responsive Weekly Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3.5 items-stretch">
        {weekDays.map((day) => {
          const daySessions = sortSessionsByTime(
            sessions.filter((s) => s.date === day.iso && s.status !== 'בוטל')
          );
          const isToday = day.iso === todayIso;
          const isSelected = day.iso === selectedDate;

          return (
            <section
              key={day.iso}
              aria-label={`${day.dayName} ${day.shortDate}`}
              className={`flex flex-col rounded-2xl border overflow-hidden bg-white transition-colors ${
                isToday
                  ? 'border-[#0F764A] ring-2 ring-[#0F764A]/20'
                  : isSelected
                  ? 'border-[#0F764A]/60'
                  : 'border-[#CBD5CE]'
              }`}
            >
              {/* Day Column Header */}
              <div
                className={`px-3.5 py-3 border-b flex items-center justify-between gap-2 ${
                  isToday
                    ? 'bg-[#0F764A] text-white border-[#0F764A]'
                    : 'bg-[#F4F7F2] text-[#111C16] border-[#CBD5CE]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDailyView(day.iso)}
                  className="text-right cursor-pointer min-w-0 focus-visible:outline-2 focus-visible:outline-white rounded"
                >
                  <div className="font-display text-sm font-bold truncate">
                    {day.dayName}
                    {isToday ? ' (היום)' : ''}
                  </div>
                  <div
                    className={`text-xs truncate ${
                      isToday ? 'text-white/90' : 'text-[#3F4D44]'
                    }`}
                  >
                    <span className="tabular-nums">{day.shortDate}</span>
                    {' · '}
                    <span>
                      {daySessions.length > 0
                        ? buildDailyPlaceSummaries(daySessions, kindergartensMap)
                            .map((p) => p.label)
                            .join(', ')
                        : 'יום פנוי'}
                    </span>
                  </div>
                </button>

                {daySessions.length > 0 && (
                  <button
                    type="button"
                    title="דו״ח ליום זה"
                    aria-label={`דו״ח יומי עבור ${day.dayName}`}
                    onClick={() => onOpenDailyReport(day.iso)}
                    className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                      isToday
                        ? 'hover:bg-white/15 text-white'
                        : 'hover:bg-white text-[#0F764A]'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Day Sessions Stack */}
              <div className="p-2.5 space-y-2.5 flex-1">
                {daySessions.length === 0 ? (
                  <div className="py-8 px-2 text-center text-xs text-[#5A665E]">
                    יום פנוי
                  </div>
                ) : (
                  daySessions.map((session) => {
                    const kg = kindergartensMap[session.kindergartenId];
                    const theme = getActivityTypeTheme(kg?.type);
                    const sessionGroup = getSessionGroup(session, kg);
                    const displayLabel = getSessionDisplayLabel(session, kg);
                    const history = getKindergartenAnimalHistory(
                      session.kindergartenId,
                      sessions,
                      animalsMap,
                      session.date,
                      session.id,
                      sessionGroup?.id,
                      kg
                    );
                    const chosenAnimals = session.animalsBrought
                      .map((id) => animalsMap[id]?.name)
                      .filter(Boolean);

                    const repeatedFromLast =
                      history.lastVisit &&
                      session.animalsBrought.some((id) =>
                        history.lastVisit!.animalIds.includes(id)
                      );

                    return (
                      <article
                        key={session.id}
                        className={`rounded-xl border p-2.5 space-y-2 ${theme.surface} ${theme.border}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111C16] tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                            {session.startTime}–{session.endTime}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={
                                session.status === 'בוצע'
                                  ? 'סמן כמתוכנן'
                                  : 'סמן כבוצע'
                              }
                              onClick={() => onToggleStatus(session)}
                              className={`min-h-[32px] px-2 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                                session.status === 'בוצע'
                                  ? 'bg-[#0F764A] border-[#0F764A] text-white'
                                  : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              <span>{session.status}</span>
                            </button>

                            <button
                              type="button"
                              aria-label="ערוך פעילות"
                              onClick={() => onEditActivity(session)}
                              className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-white border border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold">
                            <span className={theme.text}>
                              {kg?.type || 'פעילות'}
                            </span>
                            {getSessionPrice(session, kg) > 0 && (
                              <span className="tabular-nums font-bold text-[#0F764A]">
                                {formatShekels(getSessionPrice(session, kg))}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-sm font-bold text-[#111C16] leading-snug">
                            {displayLabel}
                          </h3>
                          {(() => {
                            const breakdown = getSessionGroupsBreakdown(session, kg);
                            const missing = getMissingGroupsInfo(session, sessions, kg);
                            return (
                              <>
                                {breakdown.length > 1 ? (
                                  <ul className="mt-1 text-[10px] text-[#3F4D44] space-y-0.5">
                                    {breakdown.map((b, bIdx) => (
                                      <li
                                        key={`${b.group.id}-${bIdx}`}
                                        className="flex items-center justify-between gap-1"
                                      >
                                        <span className="truncate">{b.group.name}</span>
                                        <span className="tabular-nums font-bold text-[#0F764A] shrink-0">
                                          {formatShekels(b.price)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  missing && onIncludeAllGroups && (
                                    <button
                                      type="button"
                                      onClick={() => onIncludeAllGroups(session)}
                                      className="mt-1 w-full min-h-[30px] px-2 py-1 rounded-md bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#D97706]/50 text-[#78350F] text-[10px] font-bold cursor-pointer transition-colors text-center"
                                    >
                                      כלול את כל {missing.allGroups.length} הקבוצות ({formatShekels(missing.allGroupsSum)})
                                    </button>
                                  )
                                )}
                              </>
                            );
                          })()}
                          {kg?.phone && sanitizePhoneForTel(kg.phone) && (
                            <a
                              href={`tel:${sanitizePhoneForTel(kg.phone)}`}
                              className="inline-flex items-center gap-1 text-[11px] text-[#3F4D44] hover:text-[#0F764A] tabular-nums mt-0.5"
                            >
                              <Phone className="w-3 h-3 text-[#0F764A] shrink-0" aria-hidden="true" />
                              <span>{kg.phone}</span>
                            </a>
                          )}
                          {kg?.address && (
                            <div className="flex items-start gap-1 text-[11px] text-[#3F4D44] mt-0.5">
                              <MapPin className="w-3 h-3 text-[#0F764A] shrink-0 mt-0.5" aria-hidden="true" />
                              <span className="break-words">{kg.address}</span>
                            </div>
                          )}
                        </div>

                        {/* Animal info + repeat alert */}
                        <div className="pt-1.5 border-t border-black/10 space-y-1 text-[11px]">
                          <div className="flex items-center gap-1 font-semibold text-[#111C16]">
                            <PawPrint className="w-3.5 h-3.5 text-[#0F764A] shrink-0" aria-hidden="true" />
                            <span>
                              {chosenAnimals.length > 0
                                ? chosenAnimals.join(', ')
                                : 'טרם נבחרה חיה'}
                            </span>
                          </div>

                          {history.broughtEntries.length > 0 && (
                            <div
                              className={`rounded px-2 py-1.5 space-y-1 ${
                                repeatedFromLast
                                  ? 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/50'
                                  : 'bg-white/85 text-[#78350F] border border-[#D97706]/25'
                              }`}
                            >
                              <div className="flex items-center gap-1 font-bold">
                                <AlertTriangle className="w-3 h-3 text-[#B45309] shrink-0" aria-hidden="true" />
                                <span>חיות שכבר הובאו:</span>
                              </div>
                              <ul className="space-y-0.5 pr-4">
                                {history.broughtEntries.map((entry, idx) => (
                                  <li
                                    key={`${entry.activityId}-${entry.animalId}-${idx}`}
                                    className="leading-snug flex items-baseline gap-1"
                                  >
                                    <span className="tabular-nums font-bold shrink-0">
                                      {formatShortDateDDMM(entry.date)}
                                    </span>
                                    <span aria-hidden="true">-</span>
                                    <span className={entry.isLastVisit ? 'font-bold' : 'font-medium'}>
                                      {entry.name}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Add button at column bottom */}
              <div className="p-2 border-t border-[#E3E7DF] bg-[#FAFBF9]">
                <button
                  type="button"
                  onClick={() => onAddActivity(day.iso)}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#0F764A] hover:bg-[#ECFDF5] rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>הוסף ל{day.dayName}</span>
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
