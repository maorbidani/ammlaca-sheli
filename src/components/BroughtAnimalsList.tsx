import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { KindergartenAnimalHistory } from '../types';
import { formatShortDateDDMM } from '../utils/scheduleHelpers';

interface BroughtAnimalsListProps {
  title: string;
  history: KindergartenAnimalHistory;
  highlightAnimalIds?: string[];
  emptyText?: string;
  showGroupTag?: boolean;
  onRemoveAnimal: (animalId: string, sessionId?: string) => void;
  onClearAll: () => void;
  compact?: boolean;
}

export function BroughtAnimalsList({
  title,
  history,
  highlightAnimalIds = [],
  emptyText = 'עדיין לא נרשמו חיות שהובאו.',
  showGroupTag = false,
  onRemoveAnimal,
  onClearAll,
  compact = false,
}: BroughtAnimalsListProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (history.broughtEntries.length === 0) {
    return (
      <div className="p-3 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE] text-xs text-[#3F4D44]">
        {emptyText}
      </div>
    );
  }

  const lastVisitAnimalIds = history.lastVisit?.animalIds || [];
  const hasRepeatSelected = highlightAnimalIds.some((id) =>
    lastVisitAnimalIds.includes(id)
  );

  return (
    <div
      className={`rounded-xl border text-xs space-y-2 ${
        compact ? 'p-2.5' : 'p-3'
      } ${
        hasRepeatSelected
          ? 'bg-[#FEF3C7] border-[#B45309]/50 text-[#78350F]'
          : 'bg-[#FFFBEB] border-[#D97706]/35 text-[#78350F]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-bold">
          <AlertTriangle
            className="w-4 h-4 text-[#B45309] shrink-0"
            aria-hidden="true"
          />
          <span>
            {title} ({history.broughtEntries.length})
          </span>
        </div>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1 px-2 py-1 min-h-[30px] rounded-lg bg-white border border-[#D97706]/40 hover:border-[#B91C1C] hover:text-[#B91C1C] text-[#78350F] text-[11px] font-bold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>נקה הכל</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-[#991B1B]">
              לנקות את הרשימה?
            </span>
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="px-2 py-1 min-h-[28px] rounded-md bg-[#B91C1C] text-white text-[11px] font-bold cursor-pointer"
            >
              אישור
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="px-2 py-1 min-h-[28px] rounded-md bg-white border border-[#CBD5CE] text-[#111C16] text-[11px] font-semibold cursor-pointer"
            >
              ביטול
            </button>
          </div>
        )}
      </div>

      {/* Chronological rows: oldest first, newest last. Format: DD/MM - Animal Name */}
      <ul className="divide-y divide-[#D97706]/20 rounded-lg border border-[#D97706]/25 bg-white/85 overflow-hidden">
        {history.broughtEntries.map((entry, idx) => (
          <li
            key={`${entry.activityId}-${entry.animalId}-${idx}`}
            className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs ${
              entry.isLastVisit ? 'bg-[#FEF3C7]/70 text-[#78350F]' : 'text-[#111C16]'
            }`}
          >
            <div className="min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-snug">
              <span className="tabular-nums font-bold text-[#78350F] shrink-0">
                {formatShortDateDDMM(entry.date)}
              </span>
              <span aria-hidden="true" className="text-[#92400E]">
                -
              </span>
              {entry.isLastVisit ? (
                <strong className="font-bold text-[#111C16]">{entry.name}</strong>
              ) : (
                <span className="font-semibold text-[#111C16]">{entry.name}</span>
              )}
              {entry.isLastVisit && (
                <span className="text-[10px] font-bold text-[#B45309]">(אחרונה)</span>
              )}
              {showGroupTag && entry.groupName && (
                <span className="text-[10px] text-[#5A665E]">
                  · {entry.groupName}
                </span>
              )}
            </div>

            <button
              type="button"
              aria-label={`הסר את ${entry.name} מתאריך ${formatShortDateDDMM(entry.date)}`}
              title={`הסר את ${entry.name}`}
              onClick={() => onRemoveAnimal(entry.animalId, entry.activityId)}
              className="min-w-[24px] min-h-[24px] shrink-0 flex items-center justify-center rounded-md text-[#92400E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      {hasRepeatSelected && (
        <p className="font-bold text-[#92400E]">
          אזהרה: סימנת חיה שכבר הובאה ל{title.replace(/^חיות שכבר הובאו ל|^היסטוריית /, '').replace(/:$/, '')} בביקור האחרון!
        </p>
      )}
    </div>
  );
}
