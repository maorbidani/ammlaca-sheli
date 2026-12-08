import { AlertTriangle, Check, Plus, Repeat, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  ActivitySession,
  ActivityStatus,
  ActivityType,
  Animal,
  Kindergarten,
} from '../types';
import {
  formatShortDateDDMM,
  getKindergartenAnimalHistory,
  getRemainingWeekdaysInMonth,
  HEBREW_DAYS_FULL,
  parseIsoDate,
} from '../utils/scheduleHelpers';

interface ActivityModalProps {
  initialDate: string;
  editingSession: ActivitySession | null;
  kindergartens: Kindergarten[];
  animals: Animal[];
  allSessions: ActivitySession[];
  onClose: () => void;
  onSave: (
    payload: Omit<ActivitySession, 'id'>,
    repeatDates: string[],
    editingId?: string
  ) => void;
  onDelete: (sessionId: string) => void;
  onCreateQuickKindergarten: (kg: Omit<Kindergarten, 'id'>) => Kindergarten;
}

const ACTIVITY_TYPES: ActivityType[] = [
  'גן ילדים',
  'מעון',
  'משפחתון',
  'חוג',
  'יום הולדת',
  'קייטנה',
];

const TYPE_FORM_COPY: Record<
  ActivityType,
  {
    nameLabel: string;
    namePlaceholder: string;
    contactPlaceholder: string;
    saveButton: string;
  }
> = {
  'גן ילדים': {
    nameLabel: 'שם הגן *',
    namePlaceholder: 'לדוגמה: גן סמדר',
    contactPlaceholder: 'שם הגננת',
    saveButton: 'שמור ובחר גן זה',
  },
  מעון: {
    nameLabel: 'שם המעון *',
    namePlaceholder: 'לדוגמה: מעון הדס',
    contactPlaceholder: 'שם מנהלת המעון',
    saveButton: 'שמור ובחר מעון זה',
  },
  משפחתון: {
    nameLabel: 'שם המשפחתון *',
    namePlaceholder: 'לדוגמה: משפחתון שקד',
    contactPlaceholder: 'שם המטפלת',
    saveButton: 'שמור ובחר משפחתון זה',
  },
  חוג: {
    nameLabel: 'שם החוג *',
    namePlaceholder: 'לדוגמה: חוג חיות מתנ״ס',
    contactPlaceholder: 'שם הרכזת / איש קשר',
    saveButton: 'שמור ובחר חוג זה',
  },
  'יום הולדת': {
    nameLabel: 'שם יום ההולדת / הילד/ה *',
    namePlaceholder: 'לדוגמה: יום הולדת נועה',
    contactPlaceholder: 'שם ההורה',
    saveButton: 'שמור ובחר יום הולדת זה',
  },
  קייטנה: {
    nameLabel: 'שם הקייטנה *',
    namePlaceholder: 'לדוגמה: קייטנת הקיץ',
    contactPlaceholder: 'שם איש הקשר',
    saveButton: 'שמור ובחר קייטנה זו',
  },
};

const STATUS_OPTIONS: ActivityStatus[] = ['מתוכנן', 'בוצע', 'בוטל'];

function addMinutesToTime(time: string, addMinutes: number): string {
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const total = Math.min(23 * 60 + 59, h * 60 + m + addMinutes);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function ActivityModal({
  initialDate,
  editingSession,
  kindergartens,
  animals,
  allSessions,
  onClose,
  onSave,
  onDelete,
  onCreateQuickKindergarten,
}: ActivityModalProps) {
  const [date, setDate] = useState(editingSession?.date || initialDate);
  const [startTime, setStartTime] = useState(editingSession?.startTime || '09:00');
  const [endTime, setEndTime] = useState(editingSession?.endTime || '09:45');
  const [kindergartenId, setKindergartenId] = useState(
    editingSession?.kindergartenId || kindergartens[0]?.id || ''
  );
  const [animalsBrought, setAnimalsBrought] = useState<string[]>(
    editingSession?.animalsBrought || []
  );
  const [status, setStatus] = useState<ActivityStatus>(
    editingSession?.status || 'מתוכנן'
  );
  const [priceText, setPriceText] = useState<string>(() => {
    if (typeof editingSession?.price === 'number') {
      return String(editingSession.price);
    }
    const defaultKg = kindergartens.find(
      (k) => k.id === (editingSession?.kindergartenId || kindergartens[0]?.id)
    );
    return typeof defaultKg?.defaultPrice === 'number'
      ? String(defaultKg.defaultPrice)
      : '';
  });
  const [notes, setNotes] = useState(editingSession?.notes || '');
  const [repeatWeeklyInMonth, setRepeatWeeklyInMonth] = useState(false);

  // Inline quick-add kindergarten state
  const [showNewKgForm, setShowNewKgForm] = useState(kindergartens.length === 0);
  const [newKgName, setNewKgName] = useState('');
  const [newKgType, setNewKgType] = useState<ActivityType>('גן ילדים');
  const [newKgPhone, setNewKgPhone] = useState('');
  const [newKgContact, setNewKgContact] = useState('');
  const [newKgPrice, setNewKgPrice] = useState('');
  const [formError, setFormError] = useState('');

  const animalsMap = useMemo(() => {
    const map: Record<string, Animal> = {};
    for (const a of animals) map[a.id] = a;
    return map;
  }, [animals]);

  const history = useMemo(() => {
    if (!kindergartenId) return null;
    return getKindergartenAnimalHistory(
      kindergartenId,
      allSessions,
      animalsMap,
      date,
      editingSession?.id
    );
  }, [kindergartenId, allSessions, animalsMap, date, editingSession?.id]);

  const remainingDates = useMemo(() => {
    if (!date) return [];
    return getRemainingWeekdaysInMonth(date);
  }, [date]);

  const dayOfWeekName = useMemo(() => {
    if (!date) return '';
    return HEBREW_DAYS_FULL[parseIsoDate(date).getDay()];
  }, [date]);

  const selectedKg = kindergartens.find((k) => k.id === kindergartenId);
  const activeAnimals = animals.filter((a) => a.active);

  const toggleAnimal = (animalId: string) => {
    setAnimalsBrought((prev) =>
      prev.includes(animalId)
        ? prev.filter((id) => id !== animalId)
        : [...prev, animalId]
    );
  };

  const handleQuickCreateKg = () => {
    if (
      !newKgName.trim() ||
      !newKgPhone.trim() ||
      !newKgContact.trim() ||
      newKgPrice.trim() === '' ||
      Number.isNaN(Number(newKgPrice)) ||
      Number(newKgPrice) < 0
    ) {
      setFormError('כל השדות בהוספת מסגרת חדשה הם שדות חובה (שם, סוג, טלפון, איש קשר ומחיר).');
      return;
    }
    const parsedDefaultPrice = Math.max(0, Number(newKgPrice));
    const created = onCreateQuickKindergarten({
      name: newKgName.trim(),
      type: newKgType,
      phone: newKgPhone.trim(),
      contactName: newKgContact.trim(),
      defaultPrice: parsedDefaultPrice,
    });
    setKindergartenId(created.id);
    setPriceText(String(parsedDefaultPrice));
    setShowNewKgForm(false);
    setNewKgName('');
    setNewKgPhone('');
    setNewKgContact('');
    setNewKgPrice('');
    setFormError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!kindergartenId) {
      setFormError('יש לבחור גן או להוסיף גן חדש.');
      return;
    }
    if (!date || !startTime || !endTime) {
      setFormError('יש למלא תאריך, שעת התחלה ושעת סיום.');
      return;
    }
    if (endTime <= startTime) {
      setFormError('שעת הסיום צריכה להיות מאוחרת משעת ההתחלה.');
      return;
    }

    const parsedPrice =
      priceText.trim() !== '' && !Number.isNaN(Number(priceText))
        ? Math.max(0, Number(priceText))
        : undefined;

    const datesToCreate =
      !editingSession && repeatWeeklyInMonth && remainingDates.length > 1
        ? remainingDates
        : [date];

    onSave(
      {
        date,
        startTime,
        endTime,
        kindergartenId,
        animalsBrought,
        status,
        price: parsedPrice,
        notes: notes.trim() || undefined,
      },
      datesToCreate,
      editingSession?.id
    );
  };

  const repeatedLastVisit =
    history?.lastVisit &&
    animalsBrought.some((id) => history.lastVisit!.animalIds.includes(id));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
    >
      <div className="bg-white w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#E3E7DF] shadow-xl">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-white px-5 py-4 border-b border-[#E3E7DF] flex items-center justify-between">
          <h2
            id="activity-modal-title"
            className="font-display text-lg font-bold text-[#17211B]"
          >
            {editingSession ? 'עריכת פעילות בגן' : 'הוספת פעילות חדשה'}
          </h2>
          <button
            type="button"
            aria-label="סגור"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A665E] hover:text-[#17211B] hover:bg-[#F7F8F5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {formError && (
            <div className="p-3 rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-medium text-[#991B1B]">
              {formError}
            </div>
          )}

          {/* Kindergarten Selector or Quick Create */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="kg-select"
                className="text-sm font-bold text-[#17211B]"
              >
                גן / מעון / משפחתון / חוג / יום הולדת
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowNewKgForm((v) => !v);
                  setFormError('');
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl border-2 border-[#0F764A] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#064E3B] text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded-lg bg-[#0F764A] text-white flex items-center justify-center shrink-0">
                  <Plus className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                </span>
                <span>
                  {showNewKgForm
                    ? 'חזרה לבחירה מרשימה קיימת'
                    : 'הוסף גן / חוג / יום הולדת חדש'}
                </span>
              </button>
            </div>

            {!showNewKgForm ? (
              <select
                id="kg-select"
                value={kindergartenId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setKindergartenId(nextId);
                  const chosen = kindergartens.find((k) => k.id === nextId);
                  if (!editingSession && chosen?.defaultPrice !== undefined) {
                    setPriceText(String(chosen.defaultPrice));
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm text-[#17211B] focus:outline-none focus:border-[#1D6B44]"
              >
                {kindergartens.map((kg) => (
                  <option key={kg.id} value={kg.id}>
                    {kg.name} ({kg.type}) {kg.phone ? `— ${kg.phone}` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#F7F8F5] border-2 border-[#0F764A]/25 space-y-3">
                <p className="text-[11px] font-semibold text-[#065F46]">
                  כל השדות המסומנים בכוכבית (*) הם שדות חובה.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      {TYPE_FORM_COPY[newKgType].nameLabel}
                    </label>
                    <input
                      type="text"
                      value={newKgName}
                      onChange={(e) => setNewKgName(e.target.value)}
                      placeholder={TYPE_FORM_COPY[newKgType].namePlaceholder}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      סוג מסגרת *
                    </label>
                    <select
                      value={newKgType}
                      onChange={(e) => setNewKgType(e.target.value as ActivityType)}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    >
                      {ACTIVITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      מספר טלפון *
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={newKgPhone}
                      onChange={(e) => setNewKgPhone(e.target.value)}
                      placeholder="050-0000000"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      איש קשר / גננת *
                    </label>
                    <input
                      type="text"
                      value={newKgContact}
                      onChange={(e) => setNewKgContact(e.target.value)}
                      placeholder={TYPE_FORM_COPY[newKgType].contactPlaceholder}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      מחיר קבוע לפעילות (₪) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      dir="ltr"
                      value={newKgPrice}
                      onChange={(e) => setNewKgPrice(e.target.value)}
                      placeholder="לדוגמה: 350"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleQuickCreateKg}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                  <span>{TYPE_FORM_COPY[newKgType].saveButton}</span>
                </button>
              </div>
            )}
          </div>

          {/* Date and Exact Minute Time Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="session-date"
                className="block text-xs font-semibold text-[#17211B] mb-1"
              >
                תאריך ({dayOfWeekName})
              </label>
              <input
                id="session-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#1D6B44]"
              />
            </div>

            <div>
              <label
                htmlFor="session-start"
                className="block text-xs font-semibold text-[#17211B] mb-1"
              >
                שעת התחלה (עד דקה)
              </label>
              <input
                id="session-start"
                type="time"
                step={60}
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#1D6B44]"
              />
            </div>

            <div>
              <label
                htmlFor="session-end"
                className="block text-xs font-semibold text-[#17211B] mb-1"
              >
                שעת סיום (עד דקה)
              </label>
              <input
                id="session-end"
                type="time"
                step={60}
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm tabular-nums focus:outline-none focus:border-[#1D6B44]"
              />
            </div>
          </div>

          {/* Quick Duration Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[#5A665E]">קיצור למשך פעילות:</span>
            {[30, 45, 60, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setEndTime(addMinutesToTime(startTime, mins))}
                className="px-2.5 py-1.5 min-h-[36px] rounded-md bg-[#F7F8F5] hover:bg-[#E9EDE6] border border-[#E3E7DF] text-[#17211B] font-medium tabular-nums cursor-pointer"
              >
                {mins} דק׳
              </button>
            ))}
          </div>

          {/* Repeat Weekly Toggle (when adding new activity) */}
          {!editingSession && remainingDates.length > 1 && (
            <label className="flex items-start gap-3 p-3 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF] cursor-pointer">
              <input
                type="checkbox"
                checked={repeatWeeklyInMonth}
                onChange={(e) => setRepeatWeeklyInMonth(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#1D6B44]"
              />
              <div className="text-xs space-y-0.5">
                <span className="font-semibold text-[#17211B] inline-flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-[#1D6B44]" aria-hidden="true" />
                  <span>
                    שבץ קבוע לכל ימי {dayOfWeekName} הנותרים בחודש ({remainingDates.length}{' '}
                    תאריכים)
                  </span>
                </span>
                <p className="text-[#5A665E]">
                  ייתווספו תאריכים: {remainingDates.map(formatShortDateDDMM).join(', ')}
                </p>
              </div>
            </label>
          )}

          {/* Previous Animal History Alert for Selected Kindergarten */}
          {selectedKg && history && (
            <div className="space-y-2">
              {history.lastVisit ? (
                <div
                  className={`p-3 rounded-xl border text-xs space-y-1 ${
                    repeatedLastVisit
                      ? 'bg-[#FEF3C7] border-[#B45309]/50 text-[#78350F]'
                      : 'bg-[#FFFBEB] border-[#D97706]/30 text-[#78350F]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                    <span>
                      בביקור הקודם ב{selectedKg.name} ({formatShortDateDDMM(history.lastVisit.date)}) הבאת:{' '}
                      {history.lastVisit.animalNames.join(', ')}
                    </span>
                  </div>
                  {history.recentVisits.length > 1 && (
                    <p className="text-[#92400E] pr-6">
                      היסטוריה קודמת:{' '}
                      {history.recentVisits
                        .slice(1, 4)
                        .map(
                          (v) =>
                            `${v.animalNames.join(', ')} (${formatShortDateDDMM(v.date)})`
                        )
                        .join(' · ')}
                    </p>
                  )}
                  {repeatedLastVisit && (
                    <p className="font-bold text-[#92400E] pr-6">
                      אזהרה: סימנת חיה שכבר הובאה ל{selectedKg.name} בביקור האחרון!
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-3 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF] text-xs text-[#5A665E]">
                  עדיין לא נרשמו חיות קודמות עבור {selectedKg.name}.
                </div>
              )}
            </div>
          )}

          {/* Animal Selection Grid */}
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-[#17211B]">
              איזו חיה תביאי / הבאת לפעילות זו?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {activeAnimals.map((animal) => {
                const isSelected = animalsBrought.includes(animal.id);
                const lastDate = history?.lastBroughtDateByAnimal[animal.id];
                const isFromLastVisit =
                  history?.lastVisit?.animalIds.includes(animal.id) || false;

                return (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => toggleAnimal(animal.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-right text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                      isSelected
                        ? isFromLastVisit
                          ? 'bg-[#FEF3C7] border-[#B45309] text-[#78350F] font-semibold'
                          : 'bg-[#1D6B44] border-[#1D6B44] text-white font-semibold'
                        : isFromLastVisit
                        ? 'bg-[#FFFBEB] border-[#D97706]/40 text-[#92400E] hover:border-[#B45309]'
                        : 'bg-white border-[#E3E7DF] text-[#17211B] hover:border-[#1D6B44]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{animal.name}</div>
                      {lastDate && (
                        <div
                          className={`text-[10px] tabular-nums ${
                            isSelected && !isFromLastVisit
                              ? 'text-white/85'
                              : isFromLastVisit
                              ? 'text-[#B45309]'
                              : 'text-[#5A665E]'
                          }`}
                        >
                          {isFromLastVisit
                            ? `הובאה לאחרונה (${formatShortDateDDMM(lastDate)})`
                            : `הובאה ב-${formatShortDateDDMM(lastDate)}`}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status, Price & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17211B] mb-1">
                סטטוס פעילות
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#F7F8F5] border border-[#E3E7DF] rounded-lg">
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      status === st
                        ? 'bg-white text-[#17211B] font-semibold shadow-xs'
                        : 'text-[#5A665E] hover:text-[#17211B]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="session-price"
                className="block text-xs font-semibold text-[#17211B] mb-1"
              >
                מחיר לפעילות (₪)
              </label>
              <input
                id="session-price"
                type="number"
                min={0}
                step={10}
                dir="ltr"
                value={priceText}
                onChange={(e) => setPriceText(e.target.value)}
                placeholder="350"
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm text-right tabular-nums focus:outline-none focus:border-[#1D6B44]"
              />
            </div>

            <div>
              <label
                htmlFor="session-notes"
                className="block text-xs font-semibold text-[#17211B] mb-1"
              >
                הערות (לא חובה)
              </label>
              <input
                id="session-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="שתי קבוצות, בחצר..."
                className="w-full min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm focus:outline-none focus:border-[#1D6B44]"
              />
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-3 border-t border-[#E3E7DF] flex items-center justify-between gap-3">
            {editingSession ? (
              <button
                type="button"
                onClick={() => onDelete(editingSession.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>מחק פעילות</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 min-h-[44px] text-sm font-medium text-[#5A665E] hover:text-[#17211B] border border-[#E3E7DF] rounded-lg cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="submit"
                className="px-5 py-2 min-h-[44px] text-sm font-semibold text-white bg-[#1D6B44] hover:bg-[#165536] rounded-lg transition-colors cursor-pointer"
              >
                {editingSession ? 'שמור שינויים' : 'הוסף ליומן'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
