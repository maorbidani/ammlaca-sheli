import {
  Building2,
  Edit3,
  History,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { ActivitySession, ActivityType, Animal, Kindergarten } from '../types';
import {
  formatFullDateDDMMYYYY,
  formatShekels,
  getKindergartenAnimalHistory,
} from '../utils/scheduleHelpers';
import { getActivityTypeTheme } from '../utils/themeColors';

interface KindergartensViewProps {
  kindergartens: Kindergarten[];
  sessions: ActivitySession[];
  animalsMap: Record<string, Animal>;
  onAddKindergarten: (kg: Omit<Kindergarten, 'id'>) => void;
  onUpdateKindergarten: (kg: Kindergarten) => void;
  onDeleteKindergarten: (id: string) => void;
}

const TYPES: ('הכל' | ActivityType)[] = [
  'הכל',
  'גן ילדים',
  'מעון',
  'משפחתון',
  'חוג',
  'יום הולדת',
  'קייטנה',
];

const FORM_TYPES: ActivityType[] = [
  'גן ילדים',
  'מעון',
  'משפחתון',
  'חוג',
  'יום הולדת',
  'קייטנה',
];

export function KindergartensView({
  kindergartens,
  sessions,
  animalsMap,
  onAddKindergarten,
  onUpdateKindergarten,
  onDeleteKindergarten,
}: KindergartensViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'הכל' | ActivityType>('הכל');
  const [selectedKgId, setSelectedKgId] = useState<string>(
    kindergartens[0]?.id || ''
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingKg, setEditingKg] = useState<Kindergarten | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<ActivityType>('גן ילדים');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [defaultPriceText, setDefaultPriceText] = useState('');
  const [formError, setFormError] = useState('');

  const filteredKindergartens = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kindergartens.filter((k) => {
      if (typeFilter !== 'הכל' && k.type !== typeFilter) return false;
      if (!q) return true;
      return (
        k.name.toLowerCase().includes(q) ||
        k.contactName.toLowerCase().includes(q) ||
        k.phone.includes(q)
      );
    });
  }, [kindergartens, search, typeFilter]);

  const activeKg =
    kindergartens.find((k) => k.id === selectedKgId) ||
    filteredKindergartens[0] ||
    null;

  const activeHistory = useMemo(() => {
    if (!activeKg) return null;
    return getKindergartenAnimalHistory(activeKg.id, sessions, animalsMap);
  }, [activeKg, sessions, animalsMap]);

  const openCreateForm = () => {
    setEditingKg(null);
    setName('');
    setType('גן ילדים');
    setContactName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setDefaultPriceText('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (kg: Kindergarten) => {
    setEditingKg(kg);
    setName(kg.name);
    setType(kg.type);
    setContactName(kg.contactName);
    setPhone(kg.phone);
    setAddress(kg.address || '');
    setNotes(kg.notes || '');
    setDefaultPriceText(
      typeof kg.defaultPrice === 'number' ? String(kg.defaultPrice) : ''
    );
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (
      !name.trim() ||
      !phone.trim() ||
      !contactName.trim() ||
      !address.trim() ||
      !notes.trim() ||
      defaultPriceText.trim() === '' ||
      Number.isNaN(Number(defaultPriceText)) ||
      Number(defaultPriceText) < 0
    ) {
      setFormError('יש למלא את כל השדות (שם, סוג, טלפון, איש קשר, כתובת, מחיר והערות).');
      return;
    }
    const parsedPrice = Math.max(0, Number(defaultPriceText));
    if (editingKg) {
      onUpdateKindergarten({
        ...editingKg,
        name: name.trim(),
        type,
        contactName: contactName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        defaultPrice: parsedPrice,
      });
    } else {
      onAddKindergarten({
        name: name.trim(),
        type,
        contactName: contactName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        notes: notes.trim(),
        defaultPrice: parsedPrice,
      });
    }
    setFormError('');
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#17211B]">
            גנים, מעונות, משפחתונים, חוגים ולקוחות
          </h1>
          <p className="text-sm text-[#5A665E] mt-1">
            שמירת פרטי התקשרות ומעקב מלא אחר כל החיות שהובאו לכל מסגרת לפי תאריכים.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-2.5 px-4 py-2.5 min-h-[48px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
        >
          <span className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
            <Plus className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
          </span>
          <span>הוסף גן / חוג / לקוח</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#3F4D44] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חפשי לפי שם גן, גננת או טלפון..."
            className="w-full min-h-[44px] pr-9 pl-3 py-2 bg-white border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-[#CBD5CE] rounded-xl">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === t
                  ? 'bg-[#0F764A] text-white'
                  : 'text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Split: Kindergarten List + Animal History Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Directory List */}
        <div className="lg:col-span-7 bg-white border border-[#CBD5CE] rounded-2xl overflow-hidden divide-y divide-[#E2E8E3] shadow-xs">
          {filteredKindergartens.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Building2 className="w-8 h-8 text-[#0F764A]/60 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-[#111C16]">
                לא נמצאו גנים או לקוחות תואמים
              </p>
              <button
                type="button"
                onClick={openCreateForm}
                className="text-sm font-bold text-[#0F764A] hover:underline cursor-pointer"
              >
                הוסיפי מקום חדש
              </button>
            </div>
          ) : (
            filteredKindergartens.map((kg) => {
              const history = getKindergartenAnimalHistory(kg.id, sessions, animalsMap);
              const isSelected = activeKg?.id === kg.id;
              const theme = getActivityTypeTheme(kg.type);
              return (
                <div
                  key={kg.id}
                  onClick={() => setSelectedKgId(kg.id)}
                  className={`p-4 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                    isSelected ? 'bg-[#ECFDF5]' : 'hover:bg-[#F4F7F2]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#3F4D44]">
                      <span className={`font-bold ${theme.text}`}>{kg.type}</span>
                      {kg.contactName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{kg.contactName}</span>
                        </>
                      )}
                      {typeof kg.defaultPrice === 'number' && kg.defaultPrice > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#0F764A] tabular-nums">
                            {formatShekels(kg.defaultPrice)}
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-[#111C16] truncate">
                      {kg.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#3F4D44]">
                      {kg.phone && (
                        <span className="tabular-nums font-semibold text-[#111C16]">
                          {kg.phone}
                        </span>
                      )}
                      {history.lastVisit ? (
                        <span className="text-[#0F764A] font-semibold">
                          חיה אחרונה: {history.lastVisit.animalNames.join(', ')} (
                          {formatFullDateDDMMYYYY(history.lastVisit.date)})
                        </span>
                      ) : (
                        <span>טרם נרשמו ביקורים עם חיות</span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      aria-label={`ערוך את ${kg.name}`}
                      onClick={() => openEditForm(kg)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E3E7DF] bg-white text-[#5A665E] hover:text-[#17211B] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`מחק את ${kg.name}`}
                      onClick={() => onDeleteKindergarten(kg.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E3E7DF] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Kindergarten Animal History Panel */}
        <aside className="lg:col-span-5 bg-white border border-[#E3E7DF] rounded-xl overflow-hidden">
          {activeKg ? (
            <>
              <div className="p-4 md:p-5 border-b border-[#E3E7DF] space-y-2">
                <div className="text-xs text-[#5A665E]">{activeKg.type}</div>
                <h2 className="font-display text-xl font-bold text-[#17211B]">
                  {activeKg.name}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                  {activeKg.phone && (
                    <a
                      href={`tel:${activeKg.phone}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1D6B44] hover:underline tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{activeKg.phone}</span>
                    </a>
                  )}
                  {activeKg.phone && (
                    <a
                      href={`https://wa.me/${activeKg.phone.replace(/\D/g, '').replace(/^0/, '972')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#17211B] hover:text-[#1D6B44]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>וואטסאפ</span>
                    </a>
                  )}
                  {activeKg.address && (
                    <span className="inline-flex items-center gap-1 text-[#5A665E]">
                      <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{activeKg.address}</span>
                    </span>
                  )}
                </div>

                {activeKg.notes && (
                  <p className="text-xs text-[#5A665E] pt-1">{activeKg.notes}</p>
                )}
              </div>

              <div className="p-4 md:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#17211B] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#1D6B44]" aria-hidden="true" />
                  <span>היסטוריית חיות שהובאו למקום זה</span>
                </h3>

                {activeHistory && activeHistory.recentVisits.length > 0 ? (
                  <div className="divide-y divide-[#E3E7DF] border border-[#E3E7DF] rounded-lg">
                    {activeHistory.recentVisits.map((visit, idx) => (
                      <div
                        key={visit.activityId}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2 font-semibold text-[#17211B]">
                          <PawPrint
                            className="w-3.5 h-3.5 text-[#1D6B44] shrink-0"
                            aria-hidden="true"
                          />
                          <span>{visit.animalNames.join(', ')}</span>
                          {idx === 0 && (
                            <span className="text-[11px] font-normal text-[#B45309]">
                              (ביקור אחרון)
                            </span>
                          )}
                        </div>
                        <span className="tabular-nums text-[#5A665E]">
                          {formatFullDateDDMMYYYY(visit.date)} · {visit.startTime}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#5A665E] py-4">
                    עדיין לא נרשמו פעילויות עם חיות עבור {activeKg.name}.
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-sm text-[#5A665E]">
              בחרי גן מהרשימה לצפייה בהיסטוריית החיות שלו.
            </div>
          )}
        </aside>
      </div>

      {/* Add/Edit Kindergarten Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-[#E3E7DF] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E3E7DF] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#17211B]">
                {editingKg ? 'עריכת פרטי גן / לקוח' : 'הוספת גן / לקוח חדש'}
              </h2>
              <button
                type="button"
                aria-label="סגור"
                onClick={() => setIsFormOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#5A665E] hover:text-[#17211B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-semibold text-[#991B1B]">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#17211B] mb-1">
                  {type === 'חוג'
                    ? 'שם החוג *'
                    : type === 'יום הולדת'
                    ? 'שם יום ההולדת / הילד/ה *'
                    : 'שם הגן / הלקוח *'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="לדוגמה: גן סמדר"
                  className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm focus:outline-none focus:border-[#0F764A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    סוג *
                  </label>
                  <select
                    required
                    value={type}
                    onChange={(e) => setType(e.target.value as ActivityType)}
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm bg-white focus:outline-none focus:border-[#0F764A]"
                  >
                    {FORM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    טלפון *
                  </label>
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="050-0000000"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums focus:outline-none focus:border-[#0F764A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    שם איש קשר / גננת *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="שם איש קשר"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm focus:outline-none focus:border-[#0F764A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    כתובת *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="רחוב ומספר"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm focus:outline-none focus:border-[#0F764A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    מחיר קבוע לפעילות (₪) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={10}
                    dir="ltr"
                    value={defaultPriceText}
                    onChange={(e) => setDefaultPriceText(e.target.value)}
                    placeholder="לדוגמה: 350"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums focus:outline-none focus:border-[#0F764A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#17211B] mb-1">
                    הערות קבועות *
                  </label>
                  <input
                    type="text"
                    required
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="גילאי ילדים, שער כניסה וכו׳"
                    className="w-full min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-lg text-sm focus:outline-none focus:border-[#0F764A]"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 min-h-[44px] text-sm font-medium text-[#5A665E] border border-[#CBD5CE] rounded-lg cursor-pointer"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[44px] text-sm font-bold text-white bg-[#0F764A] hover:bg-[#0B5A38] rounded-lg cursor-pointer"
                >
                  {type === 'חוג'
                    ? 'שמור חוג'
                    : type === 'יום הולדת'
                    ? 'שמור יום הולדת'
                    : type === 'מעון'
                    ? 'שמור מעון'
                    : type === 'משפחתון'
                    ? 'שמור משפחתון'
                    : type === 'קייטנה'
                    ? 'שמור קייטנה'
                    : 'שמור גן'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
