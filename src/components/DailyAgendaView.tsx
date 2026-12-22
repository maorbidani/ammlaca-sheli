import {
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Plus,
} from 'lucide-react';
import { ActivitySession, Animal, Kindergarten } from '../types';
import {
  buildDailyPlaceSummaries,
  computeDurationMinutes,
  formatDurationHebrew,
  formatHebrewDayAndDate,
  formatIsoDate,
  formatShekels,
  formatShortDateDDMM,
  getKindergartenAnimalHistory,
  getMissingGroupsInfo,
  getSessionDisplayLabel,
  getSessionGroup,
  getSessionGroupsBreakdown,
  getSessionPrice,
  HEBREW_DAYS_SHORT,
  parseIsoDate,
  sanitizePhoneForTel,
  sortSessionsByTime,
  buildWhatsAppPhone,
} from '../utils/scheduleHelpers';
import { getActivityTypeTheme } from '../utils/themeColors';
import { BroughtAnimalsList } from './BroughtAnimalsList';

interface DailyAgendaViewProps {
  selectedDate: string;
  todayIso: string;
  sessions: ActivitySession[];
  kindergartensMap: Record<string, Kindergarten>;
  animals: Animal[];
  animalsMap: Record<string, Animal>;
  onSelectDate: (dateIso: string) => void;
  onAddActivity: (dateIso: string) => void;
  onEditActivity: (session: ActivitySession) => void;
  onQuickUpdateAnimals: (sessionId: string, animalIds: string[]) => void;
  onRemoveAnimalFromHistory: (
    kindergartenId: string,
    animalId: string,
    groupId?: string,
    sessionId?: string
  ) => void;
  onClearAnimalHistory: (kindergartenId: string, groupId?: string) => void;
  onToggleStatus: (session: ActivitySession) => void;
  onIncludeAllGroups?: (session: ActivitySession) => void;
  onOpenDailyReport: (dateIso: string) => void;
}

export function DailyAgendaView({
  selectedDate,
  todayIso,
  sessions,
  kindergartensMap,
  animals,
  animalsMap,
  onSelectDate,
  onAddActivity,
  onEditActivity,
  onQuickUpdateAnimals,
  onRemoveAnimalFromHistory,
  onClearAnimalHistory,
  onToggleStatus,
  onIncludeAllGroups,
  onOpenDailyReport,
}: DailyAgendaViewProps) {
  const centerDt = parseIsoDate(selectedDate);
  const dow = centerDt.getDay();
  const weekDates: { iso: string; dayNum: number; shortDay: string }[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(centerDt);
    dt.setDate(centerDt.getDate() - dow + i);
    weekDates.push({
      iso: formatIsoDate(dt),
      dayNum: dt.getDate(),
      shortDay: HEBREW_DAYS_SHORT[dt.getDay()],
    });
  }

  const daySessions = sortSessionsByTime(
    sessions.filter((s) => s.date === selectedDate)
  );
  const activeSessions = daySessions.filter((s) => s.status !== 'בוטל');
  const completedCount = activeSessions.filter((s) => s.status === 'בוצע').length;
  const totalMinutes = activeSessions.reduce(
    (sum, s) => sum + computeDurationMinutes(s.startTime, s.endTime),
    0
  );
  const totalDayIncome = activeSessions.reduce(
    (sum, s) => sum + getSessionPrice(s, kindergartensMap[s.kindergartenId]),
    0
  );

  const shiftWeek = (daysDelta: number) => {
    const dt = parseIsoDate(selectedDate);
    dt.setDate(dt.getDate() + daysDelta);
    onSelectDate(formatIsoDate(dt));
  };

  const activeAnimals = animals.filter((a) => a.active);

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0F764A] mb-1">
            {selectedDate === todayIso ? 'הלו״ז של היום · ' : 'סדר יום מתוכנן · '}
            {formatHebrewDayAndDate(selectedDate)}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#111C16]">
            סדר יום ופעילויות בגנים
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenDailyReport(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#FDE047] hover:bg-[#FACC15] text-[#064E3B] text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>הפק דו״ח יומי</span>
          </button>

          <button
            type="button"
            onClick={() => onAddActivity(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>הוסף גן ליום זה</span>
          </button>
        </div>
      </div>

      {/* Horizontal Week Scroller + Summary Strip */}
      <div className="bg-white border border-[#CBD5CE] rounded-2xl p-4 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftWeek(-7)}
            className="px-3 py-1.5 min-h-[40px] text-xs font-semibold text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] rounded-lg border border-[#CBD5CE] cursor-pointer"
          >
            שבוע קודם
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(todayIso)}
            className="px-3 py-1.5 min-h-[40px] text-xs font-bold text-[#0F764A] hover:bg-[#ECFDF5] rounded-lg cursor-pointer"
          >
            חזור להיום
          </button>
          <button
            type="button"
            onClick={() => shiftWeek(7)}
            className="px-3 py-1.5 min-h-[40px] text-xs font-semibold text-[#3F4D44] hover:text-[#111C16] hover:bg-[#ECFDF5] rounded-lg border border-[#CBD5CE] cursor-pointer"
          >
            שבוע הבא
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 md:gap-2">
          {weekDates.map((d) => {
            const dayList = sortSessionsByTime(
              sessions.filter((s) => s.date === d.iso && s.status !== 'בוטל')
            );
            const dayPlaces = buildDailyPlaceSummaries(dayList, kindergartensMap);
            const dayNamesSummary =
              dayPlaces.length === 0
                ? '—'
                : dayPlaces.length === 1
                ? dayPlaces[0].label
                : `${dayPlaces[0].label} +${dayPlaces.length - 1}`;
            const fullDayNamesTitle = dayPlaces.map((p) => p.label).join(', ');
            const isSelected = d.iso === selectedDate;
            const isToday = d.iso === todayIso;

            return (
              <button
                key={d.iso}
                type="button"
                title={fullDayNamesTitle || undefined}
                onClick={() => onSelectDate(d.iso)}
                className={`min-h-[64px] py-2 px-1 rounded-xl border flex flex-col items-center justify-center transition-colors cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'bg-[#0F764A] border-[#0F764A] text-white shadow-xs'
                    : isToday
                    ? 'bg-[#ECFDF5] border-[#0F764A]/60 text-[#064E3B]'
                    : 'bg-[#F4F7F2] border-[#E2E8E3] hover:border-[#0F764A]/40 text-[#111C16]'
                }`}
              >
                <span
                  className={`text-[11px] font-medium ${
                    isSelected ? 'text-white/90' : 'text-[#3F4D44]'
                  }`}
                >
                  {d.shortDay}
                </span>
                <span className="tabular-nums text-base font-bold leading-tight mt-0.5">
                  {d.dayNum}
                </span>
                <span
                  className={`w-full whitespace-normal break-words leading-tight px-0.5 text-center text-[10px] font-semibold mt-0.5 ${
                    isSelected ? 'text-[#FDE047]' : 'text-[#0F764A]'
                  }`}
                >
                  {dayNamesSummary}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[#E2E8E3] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#3F4D44]">
          <span>
            המקומות היום:{' '}
            <strong className="text-[#111C16]">
              {activeSessions.length > 0
                ? buildDailyPlaceSummaries(activeSessions, kindergartensMap)
                    .map((p) => p.label)
                    .join(' · ')
                : 'אין פעילויות'}
            </strong>
          </span>
          <span>
            הושלמו:{' '}
            <strong className="tabular-nums text-[#0F764A]">
              {completedCount}/{activeSessions.length}
            </strong>
          </span>
          <span>
            שעות פעילות:{' '}
            <strong className="tabular-nums text-[#111C16]">
              {formatDurationHebrew(totalMinutes) || '—'}
            </strong>
          </span>
          {totalDayIncome > 0 && (
            <span>
              הכנסה ליום:{' '}
              <strong className="tabular-nums text-[#0F764A]">
                {formatShekels(totalDayIncome)}
              </strong>
            </span>
          )}
        </div>
      </div>

      {/* Daily Timeline List */}
      {daySessions.length === 0 ? (
        <div className="bg-white border border-[#CBD5CE] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-base font-bold text-[#111C16]">
            אין פעילויות רשומות ל-{formatHebrewDayAndDate(selectedDate)}
          </p>
          <p className="text-sm text-[#3F4D44] max-w-md mx-auto">
            הוסיפי גן, מעון, משפחתון או יום הולדת כדי לתעד שעות מדויקות ולבחור חיה שלא הובאה לאחרונה.
          </p>
          <button
            type="button"
            onClick={() => onAddActivity(selectedDate)}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>הוסף פעילות ראשונה להיום</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {daySessions.map((session) => {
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

            const cleanWhatsappPhone = buildWhatsAppPhone(kg?.phone);
            const cleanTelPhone = sanitizePhoneForTel(kg?.phone);
            const durationText = formatDurationHebrew(
              computeDurationMinutes(session.startTime, session.endTime)
            );

            return (
              <article
                key={session.id}
                className={`bg-white border-2 ${theme.border} rounded-2xl p-4 md:p-5 space-y-4 shadow-xs ${
                  session.status === 'בוטל' ? 'opacity-60' : ''
                }`}
              >
                {/* Top Row: Time + Kindergarten + Contact + Actions */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#111C16] tabular-nums bg-[#F4F7F2] px-2.5 py-1 rounded-lg border border-[#CBD5CE]">
                        <Clock className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                        {session.startTime} – {session.endTime}
                      </span>
                      {durationText && (
                        <span className="text-[#3F4D44] font-medium">{durationText}</span>
                      )}
                      <span aria-hidden="true" className="text-[#CBD5CE]">·</span>
                      <span className={`font-bold ${theme.text}`}>
                        {kg?.type || 'פעילות'}
                      </span>
                      {getSessionPrice(session, kg) > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5CE]">·</span>
                          <span className="font-bold text-[#0F764A] tabular-nums">
                            {formatShekels(getSessionPrice(session, kg))}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-xl font-bold text-[#111C16]">
                      {displayLabel}
                    </h2>

                    {(() => {
                      const breakdown = getSessionGroupsBreakdown(session, kg);
                      const missing = getMissingGroupsInfo(session, sessions, kg);
                      return (
                        <>
                          {breakdown.length > 1 ? (
                            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#0F764A]/25 text-xs">
                              {breakdown.map((b, bIdx) => (
                                <span
                                  key={`${b.group.id}-${bIdx}`}
                                  className="inline-flex items-center gap-1 font-semibold text-[#064E3B]"
                                >
                                  <span>{b.group.name}</span>
                                  <span className="tabular-nums font-bold text-[#0F764A]">
                                    ({formatShekels(b.price)})
                                  </span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            missing && (
                              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#78350F]">
                                <span className="font-semibold">
                                  נבחרה {missing.selectedCount} מתוך {missing.allGroups.length} קבוצות ({breakdown[0]?.group.name})
                                </span>
                                {onIncludeAllGroups && (
                                  <button
                                    type="button"
                                    onClick={() => onIncludeAllGroups(session)}
                                    className="px-2.5 py-1 min-h-[32px] rounded-md bg-[#0F764A] hover:bg-[#0B5A38] text-white font-bold cursor-pointer transition-colors"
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

                    <div className="space-y-1 text-xs text-[#3F4D44]">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        {kg?.phone && cleanTelPhone && (
                          <a
                            href={`tel:${cleanTelPhone}`}
                            className="inline-flex items-center gap-1.5 text-[#111C16] hover:text-[#0F764A] font-semibold tabular-nums"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                            <span>{kg.phone}</span>
                            {kg.contactName && <span className="text-[#3F4D44]">({kg.contactName})</span>}
                          </a>
                        )}
                        {kg?.phone && cleanWhatsappPhone && (
                          <a
                            href={`https://wa.me/${cleanWhatsappPhone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#0F764A] hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>וואטסאפ</span>
                          </a>
                        )}
                      </div>
                      {kg?.address && (
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#0F764A] shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="break-words">{kg.address}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleStatus(session)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        session.status === 'בוצע'
                          ? 'bg-[#0F764A] border-[#0F764A] text-white'
                          : 'bg-[#F4F7F2] border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>{session.status === 'בוצע' ? 'בוצע' : 'סמן כבוצע'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditActivity(session)}
                      className="min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border border-[#CBD5CE] text-[#111C16] hover:bg-[#F4F7F2] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                      <span>עריכה</span>
                    </button>
                  </div>
                </div>

                {/* Full Brought-Animals History List with Single & Clear-All Removal */}
                <BroughtAnimalsList
                  title={`היסטוריית ${displayLabel}:`}
                  history={history}
                  highlightAnimalIds={session.animalsBrought}
                  emptyText={`אין עדיין תיעוד חיות קודמות עבור ${displayLabel} — בחירת החיה היום תישמר למעקב עתידי.`}
                  onRemoveAnimal={(animalId, sessionId) =>
                    onRemoveAnimalFromHistory(
                      session.kindergartenId,
                      animalId,
                      sessionGroup?.id,
                      sessionId
                    )
                  }
                  onClearAll={() =>
                    onClearAnimalHistory(session.kindergartenId, sessionGroup?.id)
                  }
                  compact
                />

                {/* Quick Animal Selector */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold text-[#111C16] inline-flex items-center gap-1.5">
                      <PawPrint className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                      <span>בחרי חיה להיום (לחיצה מהירה):</span>
                    </span>
                    {session.notes && (
                      <span className="text-xs text-[#3F4D44]">הערה: {session.notes}</span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activeAnimals.map((animal) => {
                      const isSelected = session.animalsBrought.includes(animal.id);
                      const lastBrought = history.lastBroughtDateByAnimal[animal.id];
                      const wasLastVisit =
                        history.lastVisit?.animalIds.includes(animal.id) || false;

                      return (
                        <button
                          key={animal.id}
                          type="button"
                          onClick={() => {
                            const nextIds = isSelected
                              ? session.animalsBrought.filter((id) => id !== animal.id)
                              : [...session.animalsBrought, animal.id];
                            onQuickUpdateAnimals(session.id, nextIds);
                          }}
                          className={`min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                            isSelected
                              ? wasLastVisit
                                ? 'bg-[#FEF3C7] border-[#B45309] text-[#78350F] font-bold'
                                : 'bg-[#0F764A] border-[#0F764A] text-white font-bold shadow-xs'
                              : wasLastVisit
                              ? 'bg-[#FFFBEB] border-[#F59E0B]/60 text-[#92400E] hover:border-[#B45309]'
                              : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
                          }`}
                        >
                          <span>{animal.name}</span>
                          {lastBrought && (
                            <span
                              className={`text-[11px] tabular-nums ${
                                isSelected && !wasLastVisit
                                  ? 'text-white/90'
                                  : wasLastVisit
                                  ? 'text-[#B45309] font-bold'
                                  : 'text-[#3F4D44]'
                              }`}
                            >
                              {wasLastVisit
                                ? `(הובאה ב-${formatShortDateDDMM(lastBrought)})`
                                : `(${formatShortDateDDMM(lastBrought)})`}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
