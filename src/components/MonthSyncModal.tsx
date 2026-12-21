import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ActivitySession, Animal, Kindergarten, MonthSyncCandidate } from '../types';
import {
  buildMonthSyncCandidates,
  formatHebrewDayAndDate,
  formatHebrewMonthTitle,
  formatShortDateDDMM,
  getYearMonth,
  shiftYearMonth,
} from '../utils/scheduleHelpers';

interface MonthSyncModalProps {
  initialSourceMonth: string;
  initialTargetMonth: string;
  sessions: ActivitySession[];
  kindergartensMap: Record<string, Kindergarten>;
  animalsMap: Record<string, Animal>;
  onClose: () => void;
  onConfirmSync: (
    candidates: MonthSyncCandidate[],
    sourceMonth: string,
    targetMonth: string,
    replaceExistingTarget: boolean
  ) => void;
}

export function MonthSyncModal({
  initialSourceMonth,
  initialTargetMonth,
  sessions,
  kindergartensMap,
  animalsMap,
  onClose,
  onConfirmSync,
}: MonthSyncModalProps) {
  const [sourceMonth, setSourceMonth] = useState(initialSourceMonth);
  const [targetMonth, setTargetMonth] = useState(initialTargetMonth);
  const [includeBirthdays, setIncludeBirthdays] = useState(false);
  const [replaceExisting, setReplaceExisting] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const candidates = useMemo(() => {
    return buildMonthSyncCandidates(
      sessions,
      kindergartensMap,
      animalsMap,
      sourceMonth,
      targetMonth,
      includeBirthdays
    );
  }, [sessions, kindergartensMap, animalsMap, sourceMonth, targetMonth, includeBirthdays]);

  const existingTargetCount = useMemo(() => {
    return sessions.filter(
      (s) => getYearMonth(s.date) === targetMonth && s.status !== 'בוטל'
    ).length;
  }, [sessions, targetMonth]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="month-sync-title"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-2xl border border-[#E3E7DF] shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E3E7DF] flex items-center justify-between shrink-0">
          <div>
            <h2
              id="month-sync-title"
              className="font-display text-lg font-bold text-[#17211B]"
            >
              סנכרון חודש הבא לפי חודש קודם
            </h2>
            <p className="text-xs text-[#5A665E]">
              העתקת הימים, השעות והגנים עם ציון החיות שכבר הובאו בכל גן
            </p>
          </div>
          <button
            type="button"
            aria-label="סגור"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A665E] hover:text-[#17211B] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Month Pickers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF]">
            <div>
              <label className="block text-xs font-semibold text-[#17211B] mb-1">
                העתק מתוך חודש (מקור):
              </label>
              <input
                type="month"
                value={sourceMonth}
                onChange={(e) => {
                  const val = e.target.value;
                  if (!val) return;
                  setSourceMonth(val);
                  if (val >= targetMonth) {
                    setTargetMonth(shiftYearMonth(val, 1));
                  }
                }}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#E3E7DF] rounded-lg text-sm tabular-nums"
              />
              <span className="block text-[11px] text-[#5A665E] mt-1">
                {formatHebrewMonthTitle(sourceMonth)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#17211B] mb-1">
                סנכרן אל חודש (יעד):
              </label>
              <input
                type="month"
                value={targetMonth}
                onChange={(e) => e.target.value && setTargetMonth(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#E3E7DF] rounded-lg text-sm tabular-nums"
              />
              <span className="block text-[11px] text-[#5A665E] mt-1">
                {formatHebrewMonthTitle(targetMonth)}
              </span>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-2">
            <label className="flex items-center gap-2.5 text-xs text-[#17211B] cursor-pointer">
              <input
                type="checkbox"
                checked={includeBirthdays}
                onChange={(e) => setIncludeBirthdays(e.target.checked)}
                className="w-4 h-4 accent-[#1D6B44]"
              />
              <span>כלול גם ימי הולדת (ברירת המחדל מסנכרנת רק גנים, מעונות, משפחתונים וקייטנות)</span>
            </label>

            {existingTargetCount > 0 && (
              <label className="flex items-center gap-2.5 text-xs text-[#92400E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={replaceExisting}
                  onChange={(e) => setReplaceExisting(e.target.checked)}
                  className="w-4 h-4 accent-[#B45309]"
                />
                <span>
                  בחודש {formatHebrewMonthTitle(targetMonth)} כבר קיימות{' '}
                  {existingTargetCount} פעילויות — החלף אותן במקום להוסיף בנוסף
                </span>
              </label>
            )}
          </div>

          {/* Candidates Preview Table */}
          {candidates.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-[#E3E7DF] bg-[#FAFBF9] space-y-1">
              <p className="text-sm font-semibold text-[#17211B]">
                לא נמצאו פעילויות קבועות ב{formatHebrewMonthTitle(sourceMonth)}
              </p>
              <p className="text-xs text-[#5A665E]">
                הוסיפי פעילויות לחודש המקור או בחרי חודש אחר להעתקה.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#5A665E]">
                <span className="font-semibold text-[#17211B]">
                  תצוגה מקדימה: {candidates.length} פעילויות ייווצרו ב
                  {formatHebrewMonthTitle(targetMonth)}
                </span>
                <span>כולל תזכורת לחיה הקודמת בכל גן</span>
              </div>

              <div className="border border-[#E3E7DF] rounded-xl divide-y divide-[#E3E7DF] max-h-[280px] overflow-y-auto">
                {candidates.map((c, idx) => (
                  <div
                    key={`${c.sourceActivityId}-${c.targetDate}-${idx}`}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#17211B]">
                        {formatHebrewDayAndDate(c.targetDate)} ·{' '}
                        <span className="tabular-nums">
                          {c.startTime}–{c.endTime}
                        </span>
                      </div>
                      <div className="text-[#5A665E]">
                        {c.groupIds && c.groupIds.length > 1
                          ? `${c.kindergartenName} (${c.groupIds.length} קבוצות)`
                          : c.kindergartenName}{' '}
                        ({c.kindergartenType})
                      </div>
                    </div>

                    <div className="shrink-0">
                      {c.previousAnimalNames.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-[#92400E] bg-[#FEF3C7]/70 border border-[#D97706]/30 px-2.5 py-1 rounded-md">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                          <span>
                            בביקור קודם ({formatShortDateDDMM(c.lastVisitDate!)}):{' '}
                            <strong>{c.previousAnimalNames.join(', ')}</strong>
                          </span>
                        </span>
                      ) : (
                        <span className="text-[#5A665E]">טרם נרשמו חיות קודמות</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-[#E3E7DF] bg-[#FAFBF9] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[44px] text-sm font-medium text-[#5A665E] bg-white border border-[#E3E7DF] rounded-lg cursor-pointer"
          >
            ביטול
          </button>
          <button
            type="button"
            disabled={candidates.length === 0}
            onClick={() =>
              onConfirmSync(candidates, sourceMonth, targetMonth, replaceExisting)
            }
            className="inline-flex items-center gap-2 px-5 py-2 min-h-[44px] text-sm font-semibold text-white bg-[#1D6B44] hover:bg-[#165536] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
          >
            {candidates.length > 0 ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>סנכרן {candidates.length} פעילויות לחודש הבא</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>אין פעילויות לסנכרון</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
