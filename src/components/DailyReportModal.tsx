import {
  Check,
  Copy,
  MessageCircle,
  Phone,
  Printer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ActivitySession, Animal, BusinessProfile, Kindergarten } from '../types';
import {
  buildDailyReportText,
  computeDurationMinutes,
  formatDurationHebrew,
  formatHebrewDayAndDate,
  formatShekels,
  getSessionDisplayLabel,
  getSessionGroupsBreakdown,
  getSessionPrice,
  sanitizePhoneForTel,
  sortSessionsByTime,
} from '../utils/scheduleHelpers';

interface DailyReportModalProps {
  initialDate: string;
  sessions: ActivitySession[];
  kindergartensMap: Record<string, Kindergarten>;
  animalsMap: Record<string, Animal>;
  profile: BusinessProfile;
  onClose: () => void;
}

export function DailyReportModal({
  initialDate,
  sessions,
  kindergartensMap,
  animalsMap,
  profile,
  onClose,
}: DailyReportModalProps) {
  const [reportDate, setReportDate] = useState(initialDate);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const daySessions = useMemo(() => {
    return sortSessionsByTime(
      sessions.filter((s) => s.date === reportDate && s.status !== 'בוטל')
    );
  }, [sessions, reportDate]);

  const totalMinutes = daySessions.reduce(
    (sum, s) => sum + computeDurationMinutes(s.startTime, s.endTime),
    0
  );
  const totalDayIncome = daySessions.reduce(
    (sum, s) => sum + getSessionPrice(s, kindergartensMap[s.kindergartenId]),
    0
  );

  const uniqueAnimalNames = useMemo(() => {
    const set = new Set<string>();
    for (const s of daySessions) {
      for (const id of s.animalsBrought) {
        const name = animalsMap[id]?.name;
        if (name) set.add(name);
      }
    }
    return Array.from(set);
  }, [daySessions, animalsMap]);

  const reportText = useMemo(() => {
    return buildDailyReportText(
      reportDate,
      daySessions,
      kindergartensMap,
      animalsMap,
      profile
    );
  }, [reportDate, daySessions, kindergartensMap, animalsMap, profile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(reportText)}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-report-title"
    >
      <div className="print-only-area bg-white w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E3E7DF] shadow-xl overflow-hidden">
        {/* Modal Header */}
        <div className="no-print px-5 py-4 border-b border-[#E3E7DF] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="daily-report-title"
              className="font-display text-lg font-bold text-[#17211B]"
            >
              דו״ח יומי מסכם
            </h2>
            <p className="text-xs text-[#5A665E]">
              פירוט כל הגנים, השעות, מספרי הטלפון והחיות שהיו בפעילות
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="תאריך הדו״ח"
              value={reportDate}
              onChange={(e) => e.target.value && setReportDate(e.target.value)}
              className="min-h-[40px] px-3 py-1.5 border border-[#E3E7DF] rounded-lg text-sm tabular-nums bg-white"
            />
            <button
              type="button"
              aria-label="סגור"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A665E] hover:text-[#17211B] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Content */}
        <div className="p-5 md:p-6 space-y-5 overflow-y-auto flex-1">
          {/* Report Business Banner */}
          <div className="pb-4 border-b border-[#E3E7DF] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1D6B44] mb-0.5">
                {profile.businessName} · טלפון: {profile.phone}
              </p>
              <h3 className="font-display text-xl font-bold text-[#17211B]">
                סיכום פעילות ל{formatHebrewDayAndDate(reportDate)}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#5A665E]">
              <span>
                גנים ואירועים:{' '}
                <strong className="tabular-nums text-[#17211B]">
                  {daySessions.length}
                </strong>
              </span>
              <span>
                זמן כולל:{' '}
                <strong className="tabular-nums text-[#17211B]">
                  {formatDurationHebrew(totalMinutes) || '—'}
                </strong>
              </span>
              <span>
                חיות שיצאו:{' '}
                <strong className="text-[#17211B]">
                  {uniqueAnimalNames.length > 0 ? uniqueAnimalNames.join(', ') : '—'}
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

          {/* Report Table */}
          {daySessions.length === 0 ? (
            <div className="p-8 text-center border border-[#E3E7DF] rounded-xl bg-[#FAFBF9] space-y-1">
              <p className="text-sm font-semibold text-[#17211B]">
                לא נרשמו פעילויות בתאריך זה
              </p>
              <p className="text-xs text-[#5A665E]">
                בחרי תאריך אחר למעלה או הוסיפי פעילויות ליום זה ביומן.
              </p>
            </div>
          ) : (
            <div className="border border-[#E3E7DF] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm border-collapse">
                  <thead className="bg-[#F7F8F5] border-b border-[#E3E7DF] text-xs font-semibold text-[#5A665E]">
                    <tr>
                      <th className="py-3 px-4 whitespace-nowrap">שעה</th>
                      <th className="py-3 px-4">מקום וסוג פעילות</th>
                      <th className="py-3 px-4 whitespace-nowrap">טלפון ואיש קשר</th>
                      <th className="py-3 px-4">חיה שהובאה</th>
                      <th className="py-3 px-4 whitespace-nowrap">סטטוס</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E7DF]">
                    {daySessions.map((session) => {
                      const kg = kindergartensMap[session.kindergartenId];
                      const animalNames = session.animalsBrought
                        .map((id) => animalsMap[id]?.name)
                        .filter(Boolean);

                      return (
                        <tr key={session.id} className="hover:bg-[#FAFBF9]">
                          <td className="py-3.5 px-4 tabular-nums font-semibold text-[#17211B] whitespace-nowrap align-top">
                            {session.startTime}–{session.endTime}
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            <div className="font-semibold text-[#17211B]">
                              {getSessionDisplayLabel(session, kg)}
                            </div>
                            <div className="text-xs text-[#5A665E]">
                              {kg?.type || 'פעילות'}
                              {getSessionPrice(session, kg) > 0
                                ? ` · ${formatShekels(getSessionPrice(session, kg))}`
                                : ''}
                              {session.notes ? ` · ${session.notes}` : ''}
                            </div>
                            {(() => {
                              const breakdown = getSessionGroupsBreakdown(session, kg);
                              if (breakdown.length <= 1) return null;
                              return (
                                <div className="mt-1 text-[11px] text-[#064E3B] space-y-0.5">
                                  {breakdown.map((b, bIdx) => (
                                    <div key={`${b.group.id}-${bIdx}`}>
                                      {b.group.name}:{' '}
                                      <strong className="tabular-nums">
                                        {formatShekels(b.price)}
                                      </strong>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            {kg?.phone && sanitizePhoneForTel(kg.phone) ? (
                              <a
                                href={`tel:${sanitizePhoneForTel(kg.phone)}`}
                                className="inline-flex items-center gap-1.5 text-[#1D6B44] font-medium tabular-nums hover:underline"
                              >
                                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>{kg.phone}</span>
                              </a>
                            ) : (
                              <span className="text-xs text-[#5A665E]">ללא טלפון</span>
                            )}
                            {kg?.contactName && (
                              <div className="text-xs text-[#5A665E]">{kg.contactName}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 align-top">
                            {animalNames.length > 0 ? (
                              <span className="font-semibold text-[#17211B]">
                                {animalNames.join(', ')}
                              </span>
                            ) : (
                              <span className="text-xs text-[#B45309]">
                                טרם צוינה חיה
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 align-top whitespace-nowrap text-xs font-medium">
                            <span
                              className={
                                session.status === 'בוצע'
                                  ? 'text-[#1D6B44] font-semibold'
                                  : 'text-[#5A665E]'
                              }
                            >
                              {session.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="no-print px-5 py-4 border-t border-[#E3E7DF] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#1D6B44] hover:bg-[#165536] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>הדו״ח הועתק!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>העתק דו״ח לטקסט</span>
                </>
              )}
            </button>

            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-white border border-[#E3E7DF] hover:border-[#1D6B44]/50 text-[#17211B] text-sm font-medium rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#1D6B44]" aria-hidden="true" />
              <span>שתף בוואטסאפ</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-white border border-[#E3E7DF] hover:border-[#1D6B44]/50 text-[#17211B] text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#5A665E]" aria-hidden="true" />
              <span>הדפס / PDF</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[44px] text-sm font-medium text-[#5A665E] hover:text-[#17211B] cursor-pointer"
          >
            סגירה
          </button>
        </div>
      </div>
    </div>
  );
}
