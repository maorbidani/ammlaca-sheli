import {
  AlertTriangle,
  Banknote,
  Cake,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  FileText,
  GraduationCap,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Plus,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActivitySession, Animal, BusinessProfile, Kindergarten } from '../types';
import {
  buildDailyPlaceSummaries,
  buildMonthlySummaryText,
  buildMonthGrid,
  computeDurationMinutes,
  computeMonthlyKindergartenSummaries,
  computeMonthlySummaryStats,
  formatDurationHebrew,
  formatHebrewDayAndDate,
  formatHebrewGroupsCount,
  formatHebrewMonthTitle,
  formatShekels,
  formatShortDateDDMM,
  getDaysInMonth,
  getKindergartenAnimalHistory,
  getMissingGroupsInfo,
  getSessionDisplayLabel,
  getSessionGroup,
  getSessionGroupsBreakdown,
  getSessionPrice,
  getYearMonth,
  HEBREW_DAYS_SHORT,
  sanitizePhoneForTel,
  shiftYearMonth,
  sortSessionsByTime,
} from '../utils/scheduleHelpers';
import { getActivityTypeTheme } from '../utils/themeColors';

interface MonthlyCalendarViewProps {
  currentYearMonth: string;
  selectedDate: string;
  todayIso: string;
  sessions: ActivitySession[];
  kindergartensMap: Record<string, Kindergarten>;
  animalsMap: Record<string, Animal>;
  profile: BusinessProfile;
  onChangeMonth: (yearMonth: string) => void;
  onSelectDate: (dateIso: string) => void;
  onAddActivity: (dateIso: string) => void;
  onEditActivity: (session: ActivitySession) => void;
  onToggleStatus: (session: ActivitySession) => void;
  onIncludeAllGroups?: (session: ActivitySession) => void;
  onOpenMonthSync: (sourceMonth: string, targetMonth: string) => void;
  onOpenDailyReport: (dateIso: string) => void;
  onOpenWeeklyView: () => void;
}

export function MonthlyCalendarView({
  currentYearMonth,
  selectedDate,
  todayIso,
  sessions,
  kindergartensMap,
  animalsMap,
  profile,
  onChangeMonth,
  onSelectDate,
  onAddActivity,
  onEditActivity,
  onToggleStatus,
  onIncludeAllGroups,
  onOpenMonthSync,
  onOpenDailyReport,
  onOpenWeeklyView,
}: MonthlyCalendarViewProps) {
  const [summaryCopied, setSummaryCopied] = useState(false);
  const cells = buildMonthGrid(currentYearMonth);
  const prevYearMonth = shiftYearMonth(currentYearMonth, -1);
  const nextYearMonth = shiftYearMonth(currentYearMonth, 1);

  const sessionsByDate: Record<string, ActivitySession[]> = {};
  for (const s of sessions) {
    if (!sessionsByDate[s.date]) sessionsByDate[s.date] = [];
    sessionsByDate[s.date].push(s);
  }
  for (const key of Object.keys(sessionsByDate)) {
    sessionsByDate[key] = sortSessionsByTime(sessionsByDate[key]);
  }

  const currentMonthSessions = sessions.filter(
    (s) => getYearMonth(s.date) === currentYearMonth && s.status !== 'בוטל'
  );
  const prevMonthSessions = sessions.filter(
    (s) => getYearMonth(s.date) === prevYearMonth && s.status !== 'בוטל'
  );
  const nextMonthSessions = sessions.filter(
    (s) => getYearMonth(s.date) === nextYearMonth && s.status !== 'בוטל'
  );

  const todayMonth = getYearMonth(todayIso);
  const [ty, tm, td] = todayIso.split('-').map(Number);
  const daysInTodayMonth = getDaysInMonth(ty, tm - 1);
  const isEndOfCurrentMonth =
    currentYearMonth === todayMonth && daysInTodayMonth - td <= 6 && nextMonthSessions.length === 0;

  const isEmptyWithPrevData =
    currentMonthSessions.length === 0 && prevMonthSessions.length > 0;

  const selectedDaySessions = sessionsByDate[selectedDate] || [];
  const totalSelectedMinutes = selectedDaySessions
    .filter((s) => s.status !== 'בוטל')
    .reduce((sum, s) => sum + computeDurationMinutes(s.startTime, s.endTime), 0);

  const monthlyStats = useMemo(
    () => computeMonthlySummaryStats(sessions, kindergartensMap, currentYearMonth),
    [sessions, kindergartensMap, currentYearMonth]
  );

  const monthlyKgSummaries = useMemo(
    () =>
      computeMonthlyKindergartenSummaries(
        sessions,
        kindergartensMap,
        currentYearMonth
      ),
    [sessions, kindergartensMap, currentYearMonth]
  );

  const monthlySummaryText = useMemo(
    () =>
      buildMonthlySummaryText(
        currentYearMonth,
        monthlyStats,
        profile,
        monthlyKgSummaries
      ),
    [currentYearMonth, monthlyStats, profile, monthlyKgSummaries]
  );

  const handleCopyMonthlySummary = async () => {
    try {
      await navigator.clipboard.writeText(monthlySummaryText);
      setSummaryCopied(true);
      setTimeout(() => setSummaryCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      {/* Proactive End-of-Month / Empty Month Sync Prompt */}
      {(isEmptyWithPrevData || isEndOfCurrentMonth) && (
        <section
          aria-label="הצעה לסנכרון חודשי"
          className="bg-[#FFFBEB] border-2 border-[#F59E0B]/50 rounded-2xl p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <h2 className="font-display text-base md:text-lg font-bold text-[#78350F]">
              {isEmptyWithPrevData
                ? `החודש ${formatHebrewMonthTitle(currentYearMonth)} עדיין ריק — לסנכרן כמו ${formatHebrewMonthTitle(prevYearMonth)}?`
                : `החודש מתקרב לסיומו — האם ${formatHebrewMonthTitle(nextYearMonth)} יהיה דומה לחודש הנוכחי?`}
            </h2>
            <p className="text-sm text-[#92400E]">
              {isEmptyWithPrevData
                ? `נמצאו ${prevMonthSessions.length} פעילויות בחודש הקודם. ניתן להעתיק את כל הימים, השעות והגנים אוטומטית עם תזכורת לחיות שכבר הבאת.`
                : `ניתן לסנכרן את כל ימי השבוע, השעות והגנים אל ${formatHebrewMonthTitle(nextYearMonth)} בלחיצה אחת, כולל ציון החיות הקודמות בכל גן.`}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() =>
                isEmptyWithPrevData
                  ? onOpenMonthSync(prevYearMonth, currentYearMonth)
                  : onOpenMonthSync(currentYearMonth, nextYearMonth)
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>כן, סנכרן את החודש</span>
            </button>
          </div>
        </section>
      )}

      {/* Workspace Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-white border border-[#CBD5CE] rounded-xl p-1 shadow-xs">
            <button
              type="button"
              aria-label="חודש קודם"
              onClick={() => onChangeMonth(prevYearMonth)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] rounded-lg transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <h1 className="font-display text-lg md:text-xl font-bold text-[#111C16] px-3 min-w-[140px] text-center whitespace-nowrap">
              {formatHebrewMonthTitle(currentYearMonth)}
            </h1>
            <button
              type="button"
              aria-label="חודש הבא"
              onClick={() => onChangeMonth(nextYearMonth)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] rounded-lg transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onChangeMonth(getYearMonth(todayIso));
              onSelectDate(todayIso);
            }}
            className="px-3.5 py-2 min-h-[44px] text-sm font-semibold bg-white border border-[#CBD5CE] hover:bg-[#ECFDF5] hover:border-[#0F764A] text-[#0F764A] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            היום
          </button>

          <button
            type="button"
            onClick={onOpenWeeklyView}
            className="px-3.5 py-2 min-h-[44px] text-sm font-medium bg-white border border-[#CBD5CE] hover:bg-[#F4F7F2] text-[#111C16] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            תצוגה שבועית
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenMonthSync(currentYearMonth, nextYearMonth)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-sm font-semibold bg-white border border-[#CBD5CE] hover:border-[#0F764A] text-[#111C16] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Copy className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
            <span>סנכרן לחודש הבא</span>
          </button>

          <button
            type="button"
            onClick={() => onAddActivity(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-sm font-bold bg-[#0F764A] hover:bg-[#0B5A38] text-white rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>פעילות חדשה</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Desktop Split: Calendar Grid + Selected Day Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Calendar Grid (7 columns) */}
        <div className="lg:col-span-7 xl:col-span-8 bg-white border border-[#CBD5CE] rounded-2xl overflow-hidden shadow-xs">
          <div className="px-4 py-3 border-b border-[#CBD5CE] bg-[#F4F7F2] flex items-center justify-between text-xs text-[#3F4D44]">
            <span>לחצי על יום בלוח לצפייה בפירוט או להוספת גנים</span>
            <span className="tabular-nums font-bold text-[#0F764A]">
              {currentMonthSessions.length} פעילויות החודש
            </span>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 border-b border-[#CBD5CE] bg-[#ECFDF5]/60">
            {HEBREW_DAYS_SHORT.map((dayLabel) => (
              <div
                key={dayLabel}
                className="py-2.5 text-center text-xs font-bold text-[#064E3B]"
              >
                {dayLabel}
              </div>
            ))}
          </div>

          {/* Calendar Cells */}
          <div className="grid grid-cols-7 divide-x divide-x-reverse divide-[#E2E8E3]">
            {cells.map((cell) => {
              const daySessions = (sessionsByDate[cell.date] || []).filter(
                (s) => s.status !== 'בוטל'
              );
              const isSelected = cell.date === selectedDate;
              const isToday = cell.date === todayIso;

              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => onSelectDate(cell.date)}
                  className={`min-h-[86px] md:min-h-[112px] p-1 md:p-2 border-b border-[#E2E8E3] text-right flex flex-col justify-start transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F764A] ${
                    !cell.isCurrentMonth
                      ? 'bg-[#F9FAF8] text-[#8C9890]'
                      : isSelected
                      ? 'bg-[#ECFDF5] ring-2 ring-inset ring-[#0F764A]'
                      : 'bg-white hover:bg-[#F4F7F2]'
                  }`}
                >
                  <div className="w-full flex items-center justify-between mb-1">
                    <span
                      className={`tabular-nums text-xs md:text-sm font-bold w-6 h-6 flex items-center justify-center rounded-md ${
                        isToday
                          ? 'bg-[#0F764A] text-white'
                          : isSelected
                          ? 'text-[#0F764A]'
                          : ''
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {daySessions.length > 0 && (
                      <span className="tabular-nums text-[11px] font-semibold text-[#3F4D44] hidden sm:inline">
                        {daySessions.length}
                      </span>
                    )}
                  </div>

                  {/* Desktop semantic color chips grouping same-day kindergarten groups e.g. "גן תמר (2 קבוצות)" */}
                  {(() => {
                    const placeSummaries = buildDailyPlaceSummaries(
                      daySessions,
                      kindergartensMap
                    );
                    return (
                      <>
                        <div className="w-full space-y-1 hidden sm:block">
                          {placeSummaries.slice(0, 3).map((place) => {
                            const kg = kindergartensMap[place.kindergartenId];
                            const theme = getActivityTypeTheme(kg?.type);
                            const firstAnimalId = place.sessions.find(
                              (s) => s.animalsBrought.length > 0
                            )?.animalsBrought[0];
                            return (
                              <div
                                key={place.kindergartenId}
                                className={`text-[11px] leading-[1.25] px-1.5 py-1 rounded border whitespace-normal break-words ${theme.surface} ${theme.border} text-[#111C16]`}
                              >
                                <span className="tabular-nums font-bold">
                                  {place.firstSession.startTime}
                                </span>{' '}
                                <span className="font-medium">{place.label}</span>
                                {firstAnimalId && animalsMap[firstAnimalId]?.name && (
                                  <span className={`font-semibold ${theme.text}`}>
                                    {' · '}
                                    {animalsMap[firstAnimalId].name}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                          {placeSummaries.length > 3 && (
                            <div className="text-[11px] text-[#0F764A] font-bold px-1">
                              + עוד {placeSummaries.length - 3}
                            </div>
                          )}
                        </div>

                        {/* Mobile place-name chips with multi-line wrapping */}
                        {placeSummaries.length > 0 && (
                          <div className="sm:hidden w-full space-y-1 mt-0.5">
                            {placeSummaries.slice(0, 2).map((place) => {
                              const kg = kindergartensMap[place.kindergartenId];
                              const theme = getActivityTypeTheme(kg?.type);
                              const firstAnimalId = place.sessions.find(
                                (s) => s.animalsBrought.length > 0
                              )?.animalsBrought[0];
                              return (
                                <div
                                  key={place.kindergartenId}
                                  className={`text-[10px] leading-[1.2] font-bold px-1 py-0.5 rounded border whitespace-normal break-words text-right ${theme.surface} ${theme.border} text-[#111C16]`}
                                >
                                  <span>{place.label}</span>
                                  {firstAnimalId && animalsMap[firstAnimalId]?.name && (
                                    <span className={`font-semibold ${theme.text}`}>
                                      {' · '}
                                      {animalsMap[firstAnimalId].name}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                            {placeSummaries.length > 2 && (
                              <div className="text-[9px] font-bold text-[#0F764A] text-center leading-tight">
                                +{placeSummaries.length - 2} נוספים
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector Panel */}
        <aside className="lg:col-span-5 xl:col-span-4 bg-white border border-[#CBD5CE] rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 md:p-5 border-b border-[#CBD5CE] bg-[#F4F7F2] flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#0F764A] mb-0.5">
                {selectedDate === todayIso ? 'היום · ' : ''}
                פירוט פעילויות ליום הנבחר
              </p>
              <h2 className="font-display text-lg font-bold text-[#111C16]">
                {formatHebrewDayAndDate(selectedDate)}
              </h2>
              {selectedDaySessions.length > 0 && (
                <p className="text-xs text-[#3F4D44] mt-1 tabular-nums">
                  {selectedDaySessions.filter((s) => s.status !== 'בוטל').length} פעילויות ·{' '}
                  {formatDurationHebrew(totalSelectedMinutes) || 'ללא משך מוגדר'}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenDailyReport(selectedDate)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold bg-[#FDE047] hover:bg-[#FACC15] text-[#064E3B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>דו״ח ליום זה</span>
            </button>
          </div>

          <div className="divide-y divide-[#E2E8E3]">
            {selectedDaySessions.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <CalendarPlus className="w-9 h-9 text-[#0F764A]/60 mx-auto" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#111C16]">
                    אין פעילויות מתוכננות ליום זה
                  </p>
                  <p className="text-xs text-[#3F4D44]">
                    ניתן להוסיף גן, מעון, משפחתון או יום הולדת עם שעות מדויקות עד לדקה.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddActivity(selectedDate)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>הוסף פעילות ליום זה</span>
                </button>
              </div>
            ) : (
              selectedDaySessions.map((session) => {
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

                const repeatedFromLastVisit =
                  history.lastVisit &&
                  session.animalsBrought.some((id) =>
                    history.lastVisit!.animalIds.includes(id)
                  );

                return (
                  <div
                    key={session.id}
                    className={`p-4 space-y-3 ${
                      session.status === 'בוטל' ? 'opacity-60 bg-[#FAFBF9]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4D44] tabular-nums">
                          <span className="inline-flex items-center gap-1 font-bold text-[#111C16]">
                            <Clock className="w-3.5 h-3.5 text-[#0F764A] shrink-0" aria-hidden="true" />
                            {session.startTime}–{session.endTime}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${theme.text}`}>
                            {kg?.type || 'פעילות'}
                          </span>
                          {getSessionPrice(session, kg) > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-[#0F764A]">
                                {formatShekels(getSessionPrice(session, kg))}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display text-base font-bold text-[#111C16] truncate">
                          {displayLabel}
                        </h3>

                        {(() => {
                          const breakdown = getSessionGroupsBreakdown(session, kg);
                          const missing = getMissingGroupsInfo(session, sessions, kg);
                          return (
                            <>
                              {breakdown.length > 1 ? (
                                <ul className="text-[11px] text-[#3F4D44] space-y-0.5 pr-1">
                                  {breakdown.map((b, bIdx) => (
                                    <li
                                      key={`${b.group.id}-${bIdx}`}
                                      className="flex items-center justify-between gap-2"
                                    >
                                      <span className="truncate">
                                        {bIdx + 1}. {b.group.name}
                                      </span>
                                      <span className="tabular-nums font-bold text-[#0F764A] shrink-0">
                                        {formatShekels(b.price)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                missing && (
                                  <div className="p-2 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-[11px] text-[#78350F] space-y-1.5">
                                    <div className="font-semibold">
                                      נבחרה {missing.selectedCount} מתוך {missing.allGroups.length} קבוצות ({breakdown[0]?.group.name})
                                    </div>
                                    {onIncludeAllGroups && (
                                      <button
                                        type="button"
                                        onClick={() => onIncludeAllGroups(session)}
                                        className="w-full min-h-[34px] px-2.5 py-1 rounded-md bg-[#0F764A] hover:bg-[#0B5A38] text-white font-bold cursor-pointer transition-colors"
                                      >
                                        כלול את כל {missing.allGroups.length} הקבוצות ({formatShekels(missing.allGroupsSum)})
                                      </button>
                                    )}
                                  </div>
                                )
                              )}
                            </>
                          );
                        })()}

                        {(kg?.phone && sanitizePhoneForTel(kg.phone)) || kg?.address ? (
                          <div className="space-y-1 pt-0.5">
                            {kg?.phone && sanitizePhoneForTel(kg.phone) && (
                              <a
                                href={`tel:${sanitizePhoneForTel(kg.phone)}`}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3F4D44] hover:text-[#0F764A] tabular-nums"
                              >
                                <Phone className="w-3.5 h-3.5 text-[#0F764A] shrink-0" aria-hidden="true" />
                                <span>{kg.phone}</span>
                                {kg.contactName && <span>({kg.contactName})</span>}
                              </a>
                            )}
                            {kg?.address && (
                              <div className="flex items-start gap-1.5 text-xs font-medium text-[#3F4D44]">
                                <MapPin className="w-3.5 h-3.5 text-[#0F764A] shrink-0 mt-0.5" aria-hidden="true" />
                                <span className="break-words">{kg.address}</span>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          title={session.status === 'בוצע' ? 'סמן כמתוכנן' : 'סמן כבוצע'}
                          onClick={() => onToggleStatus(session)}
                          className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                            session.status === 'בוצע'
                              ? 'bg-[#0F764A] border-[#0F764A] text-white'
                              : 'bg-white border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{session.status}</span>
                        </button>

                        <button
                          type="button"
                          aria-label="ערוך פעילות"
                          onClick={() => onEditActivity(session)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Animal History Warning / Chronological List (oldest first) */}
                    {history.broughtEntries.length > 0 && (
                      <div
                        className={`px-3 py-2.5 rounded-xl border text-xs space-y-1.5 ${
                          repeatedFromLastVisit
                            ? 'bg-[#FEF3C7] border-[#D97706] text-[#78350F]'
                            : 'bg-[#FFFBEB] border-[#FCD34D] text-[#78350F]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <AlertTriangle
                            className="w-4 h-4 text-[#B45309] shrink-0"
                            aria-hidden="true"
                          />
                          <span>חיות שכבר הובאו:</span>
                        </div>
                        <ul className="divide-y divide-[#D97706]/20 rounded-lg border border-[#D97706]/25 bg-white/80 overflow-hidden">
                          {history.broughtEntries.map((entry, idx) => (
                            <li
                              key={`${entry.activityId}-${entry.animalId}-${idx}`}
                              className={`px-2.5 py-1 flex items-center gap-1.5 leading-snug ${
                                entry.isLastVisit ? 'bg-[#FEF3C7]/70 font-bold' : ''
                              }`}
                            >
                              <span className="tabular-nums font-bold text-[#78350F] shrink-0">
                                {formatShortDateDDMM(entry.date)}
                              </span>
                              <span aria-hidden="true" className="text-[#92400E]">
                                -
                              </span>
                              <span className="text-[#111C16] font-semibold">
                                {entry.name}
                              </span>
                              {entry.isLastVisit && (
                                <span className="text-[10px] font-bold text-[#B45309]">
                                  (אחרונה)
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                        {repeatedFromLastVisit && (
                          <span className="block pt-0.5 font-semibold">
                            שימי לב: נבחרה חיה שכבר הובאה למסגרת זו בפעילות הקודמת.
                          </span>
                        )}
                      </div>
                    )}

                    {/* Current Activity Animal Selection Summary */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        <PawPrint className="w-3.5 h-3.5 text-[#0F764A] shrink-0" aria-hidden="true" />
                        {chosenAnimals.length > 0 ? (
                          <span className="font-bold text-[#111C16]">
                            חיות לפעילות זו: {chosenAnimals.join(', ')}
                          </span>
                        ) : (
                          <span className="text-[#3F4D44]">טרם נבחרה חיה לפעילות זו</span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEditActivity(session)}
                        className="text-xs font-bold text-[#0F764A] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1"
                      >
                        {chosenAnimals.length > 0 ? 'עדכן חיה' : 'בחר חיה'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {selectedDaySessions.length > 0 && (
            <div className="p-3 border-t border-[#CBD5CE] bg-[#F4F7F2]">
              <button
                type="button"
                onClick={() => onAddActivity(selectedDate)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-bold text-[#0F764A] hover:bg-[#ECFDF5] rounded-xl transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>הוסף גן נוסף ליום זה</span>
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* End-of-Month Summary: Activity Counts + Financial Earnings */}
      <section
        aria-label="סיכום סוף חודש וכספים"
        className="bg-white border-2 border-[#0F764A]/25 rounded-2xl overflow-hidden shadow-xs"
      >
        <div className="px-4 md:px-6 py-4 bg-gradient-to-l from-[#ECFDF5] via-[#F4F7F2] to-[#FFFBEB] border-b border-[#CBD5CE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg md:text-xl font-bold text-[#064E3B]">
              סיכום סוף חודש — {formatHebrewMonthTitle(currentYearMonth)}
            </h2>
            <p className="text-xs md:text-sm text-[#3F4D44]">
              פירוט כמות ימי הולדת, הפעלות וחוגים בחודש וסיכום כספי של ההכנסות
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMonthlySummary}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              {summaryCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>הסיכום הועתק!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>העתק סיכום חודשי</span>
                </>
              )}
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(monthlySummaryText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white border border-[#CBD5CE] hover:border-[#0F764A] text-[#111C16] text-xs font-semibold rounded-xl transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
              <span>שתף סיכום בוואטסאפ</span>
            </a>
          </div>
        </div>

        <div className="p-4 md:p-6 space-y-5">
          {/* Activity Breakdown Cards with Full Per-Category Earnings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#065F46]">
                <span>גנים והפעלות</span>
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-display text-2xl font-bold text-[#111C16] tabular-nums">
                  {monthlyStats.categories.activations.count}
                </div>
                <div className="text-sm font-bold text-[#065F46] tabular-nums">
                  כלל רווחים: {formatShekels(monthlyStats.categories.activations.totalEarnings)}
                </div>
              </div>
              <div className="pt-1.5 border-t border-[#6EE7B7]/60 flex items-center justify-between text-[11px] text-[#065F46] tabular-nums">
                <span>בוצע: {formatShekels(monthlyStats.categories.activations.actualEarnings)}</span>
                <span>מתוכנן: {formatShekels(monthlyStats.categories.activations.plannedEarnings)}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F3FF] border border-[#C4B5FD] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#5B21B6]">
                <span>חוגים</span>
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-display text-2xl font-bold text-[#111C16] tabular-nums">
                  {monthlyStats.categories.classes.count}
                </div>
                <div className="text-sm font-bold text-[#5B21B6] tabular-nums">
                  כלל רווחים: {formatShekels(monthlyStats.categories.classes.totalEarnings)}
                </div>
              </div>
              <div className="pt-1.5 border-t border-[#C4B5FD]/60 flex items-center justify-between text-[11px] text-[#5B21B6] tabular-nums">
                <span>בוצע: {formatShekels(monthlyStats.categories.classes.actualEarnings)}</span>
                <span>מתוכנן: {formatShekels(monthlyStats.categories.classes.plannedEarnings)}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FFF1F2] border border-[#FDA4AF] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[#9F1239]">
                <span>ימי הולדת</span>
                <Cake className="w-4 h-4 shrink-0" aria-hidden="true" />
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-display text-2xl font-bold text-[#111C16] tabular-nums">
                  {monthlyStats.categories.birthdays.count}
                </div>
                <div className="text-sm font-bold text-[#9F1239] tabular-nums">
                  כלל רווחים: {formatShekels(monthlyStats.categories.birthdays.totalEarnings)}
                </div>
              </div>
              <div className="pt-1.5 border-t border-[#FDA4AF]/60 flex items-center justify-between text-[11px] text-[#9F1239] tabular-nums">
                <span>בוצע: {formatShekels(monthlyStats.categories.birthdays.actualEarnings)}</span>
                <span>מתוכנן: {formatShekels(monthlyStats.categories.birthdays.plannedEarnings)}</span>
              </div>
            </div>
          </div>

          {/* Financial Earnings Summary Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
            <div className="p-4 rounded-xl bg-[#0F764A] text-white space-y-1 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-[#A7F3D0]">
                <span>הרווחתי החודש בפועל (בוצע)</span>
                <Banknote className="w-4 h-4 shrink-0" aria-hidden="true" />
              </div>
              <div className="font-display text-2xl md:text-3xl font-bold tabular-nums">
                {formatShekels(monthlyStats.earnedActual)}
              </div>
              <div className="text-xs text-white/90 tabular-nums">
                מתוך {monthlyStats.completedCount} פעילויות שסומנו כבוצעו
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-[#78350F] space-y-1">
              <div className="text-xs font-bold text-[#92400E]">
                צפי מפעילויות שטרם בוצעו (מתוכנן)
              </div>
              <div className="font-display text-2xl font-bold tabular-nums text-[#111C16]">
                {formatShekels(monthlyStats.expectedPlanned)}
              </div>
              <div className="text-xs text-[#92400E] tabular-nums">
                {monthlyStats.plannedCount} פעילויות מתוכננות בהמשך החודש
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE] text-[#111C16] space-y-1">
              <div className="text-xs font-bold text-[#3F4D44]">
                סה״כ צפי כספי לכל החודש
              </div>
              <div className="font-display text-2xl font-bold tabular-nums text-[#0F764A]">
                {formatShekels(monthlyStats.totalProjected)}
              </div>
              <div className="text-xs text-[#3F4D44] tabular-nums">
                סה״כ {monthlyStats.totalActive} פעילויות בחודש זה
              </div>
            </div>
          </div>

          {/* Per-Kindergarten & Separate Group Pricing Breakdown */}
          {monthlyKgSummaries.length > 0 && (
            <div className="pt-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#111C16]">
                  סיכום לפי גנים וקבוצות (מתומחר בנפרד לכל קבוצה)
                </h3>
                <span className="text-xs text-[#3F4D44]">
                  קבוצות מוצגות בתוך יחידת הגן עם סיכום נפרד לכל קבוצה
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {monthlyKgSummaries.map((kgSum) => {
                  const theme = getActivityTypeTheme(kgSum.kindergartenType);
                  return (
                    <div
                      key={kgSum.kindergartenId}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${theme.surface} ${theme.border}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className={`text-[11px] font-bold ${theme.text}`}>
                            {kgSum.kindergartenType}
                            {kgSum.groups.length > 1
                              ? ` · ${formatHebrewGroupsCount(kgSum.groups.length)}`
                              : kgSum.hasMultipleGroups
                              ? ` · ${formatHebrewGroupsCount(kgSum.groups.length)}`
                              : ''}
                          </div>
                          <div className="font-display text-base font-bold text-[#111C16]">
                            {kgSum.kindergartenName}
                          </div>
                        </div>
                        <div className="text-left shrink-0 tabular-nums">
                          <div className="text-[11px] text-[#3F4D44]">סה״כ לגן</div>
                          <div className="font-display text-base font-bold text-[#064E3B]">
                            {formatShekels(kgSum.totalEarnings)}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg border border-black/10 bg-white overflow-hidden divide-y divide-[#E2E8E3]">
                        {kgSum.groups.map((grp, idx) => (
                          <div
                            key={grp.groupKey}
                            className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="w-5 h-5 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#0F764A] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-[#111C16]">
                                  {grp.groupName}
                                </div>
                                <div className="text-[11px] text-[#3F4D44] tabular-nums">
                                  {grp.sessionsCount} פעילויות · בוצע: {formatShekels(grp.actualEarnings)} · מתוכנן: {formatShekels(grp.plannedEarnings)}
                                </div>
                              </div>
                            </div>
                            <span className="font-bold text-[#0F764A] tabular-nums shrink-0">
                              {formatShekels(grp.totalEarnings)}
                            </span>
                          </div>
                        ))}
                        <div className="px-3 py-2 bg-[#ECFDF5] flex items-center justify-between gap-2 text-xs font-bold text-[#064E3B]">
                          <span>סה״כ לכל הקבוצות בגן:</span>
                          <span className="tabular-nums text-sm">
                            {formatShekels(kgSum.totalEarnings)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
