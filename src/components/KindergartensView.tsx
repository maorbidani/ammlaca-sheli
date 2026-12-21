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
import {
  ActivitySession,
  ActivityType,
  Animal,
  Kindergarten,
  KindergartenGroup,
} from '../types';
import {
  buildWhatsAppPhone,
  formatFullDateDDMMYYYY,
  formatShekels,
  formatShortDateDDMM,
  getEffectiveGroups,
  getKindergartenAnimalHistory,
  getSessionGroupsBreakdown,
  sanitizePhoneForTel,
} from '../utils/scheduleHelpers';
import { getActivityTypeTheme } from '../utils/themeColors';
import { BroughtAnimalsList } from './BroughtAnimalsList';

interface KindergartensViewProps {
  kindergartens: Kindergarten[];
  sessions: ActivitySession[];
  animalsMap: Record<string, Animal>;
  onAddKindergarten: (kg: Omit<Kindergarten, 'id'>) => void;
  onUpdateKindergarten: (kg: Kindergarten) => void;
  onDeleteKindergarten: (id: string) => void;
  onAddGroupToKindergarten: (
    kindergartenId: string,
    groupName: string,
    groupPrice: number
  ) => KindergartenGroup | null;
  onRemoveAnimalFromHistory: (
    kindergartenId: string,
    animalId: string,
    groupId?: string,
    sessionId?: string
  ) => void;
  onClearAnimalHistory: (kindergartenId: string, groupId?: string) => void;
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
  onAddGroupToKindergarten,
  onRemoveAnimalFromHistory,
  onClearAnimalHistory,
}: KindergartensViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'הכל' | ActivityType>('הכל');
  const [selectedKgId, setSelectedKgId] = useState<string>(
    kindergartens[0]?.id || ''
  );
  const [historyGroupFilter, setHistoryGroupFilter] = useState<string>('all');

  // Inline group add/edit inside the right detail panel
  const [showInlineAddGroup, setShowInlineAddGroup] = useState(false);
  const [inlineGroupName, setInlineGroupName] = useState('');
  const [inlineGroupPrice, setInlineGroupPrice] = useState('');
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupPrice, setEditGroupPrice] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingKg, setEditingKg] = useState<Kindergarten | null>(null);

  const [name, setName] = useState('');
  const [type, setType] = useState<ActivityType>('גן ילדים');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [defaultPriceText, setDefaultPriceText] = useState('');
  const [formGroups, setFormGroups] = useState<KindergartenGroup[]>([]);
  const [formError, setFormError] = useState('');

  const filteredKindergartens = useMemo(() => {
    const q = search.trim().toLowerCase();
    return kindergartens.filter((k) => {
      if (typeFilter !== 'הכל' && k.type !== typeFilter) return false;
      if (!q) return true;
      return (
        k.name.toLowerCase().includes(q) ||
        k.contactName.toLowerCase().includes(q) ||
        k.phone.includes(q) ||
        (k.groups || []).some((g) => g.name.toLowerCase().includes(q))
      );
    });
  }, [kindergartens, search, typeFilter]);

  const activeKg =
    kindergartens.find((k) => k.id === selectedKgId) ||
    filteredKindergartens[0] ||
    null;

  const activeGroups = useMemo(
    () => (activeKg ? getEffectiveGroups(activeKg) : []),
    [activeKg]
  );

  const scopedGroupId =
    historyGroupFilter !== 'all' &&
    activeGroups.some((g) => g.id === historyGroupFilter)
      ? historyGroupFilter
      : undefined;

  const activeHistory = useMemo(() => {
    if (!activeKg) return null;
    return getKindergartenAnimalHistory(
      activeKg.id,
      sessions,
      animalsMap,
      undefined,
      undefined,
      scopedGroupId,
      activeKg
    );
  }, [activeKg, sessions, animalsMap, scopedGroupId]);

  const activeGroupTotals = useMemo(() => {
    if (!activeKg) return [];
    const kgSessions = sessions.filter(
      (s) => s.kindergartenId === activeKg.id && s.status !== 'בוטל'
    );
    const statsByGroup = new Map<
      string,
      { sessionsCount: number; total: number; completed: number }
    >();
    for (const g of activeGroups) {
      statsByGroup.set(g.id, { sessionsCount: 0, total: 0, completed: 0 });
    }
    for (const s of kgSessions) {
      const breakdown = getSessionGroupsBreakdown(s, activeKg);
      for (const { group, price } of breakdown) {
        const entry =
          statsByGroup.get(group.id) ||
          statsByGroup.get(activeGroups[0]?.id || 'default');
        if (!entry) continue;
        entry.sessionsCount += 1;
        entry.total += price;
        if (s.status === 'בוצע') {
          entry.completed += price;
        }
      }
    }
    return activeGroups.map((g) => {
      const entry = statsByGroup.get(g.id) || {
        sessionsCount: 0,
        total: 0,
        completed: 0,
      };
      return {
        group: g,
        sessionsCount: entry.sessionsCount,
        total: entry.total,
        completed: entry.completed,
      };
    });
  }, [activeKg, activeGroups, sessions]);

  const openCreateForm = () => {
    setEditingKg(null);
    setName('');
    setType('גן ילדים');
    setContactName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setDefaultPriceText('');
    setFormGroups([]);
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
    const effective = getEffectiveGroups(kg);
    setFormGroups(
      kg.groups && kg.groups.length > 0
        ? kg.groups.map((g) => ({ ...g }))
        : effective.map((g) => ({ ...g }))
    );
    setFormError('');
    setIsFormOpen(true);
  };

  const handleAddGroupInModal = () => {
    const baseName = name.trim() || 'קבוצה';
    const basePrice =
      defaultPriceText.trim() !== '' && !Number.isNaN(Number(defaultPriceText))
        ? Math.max(0, Number(defaultPriceText))
        : 0;

    if (formGroups.length === 0) {
      setFormGroups([
        {
          id: `grp-${Date.now()}-1`,
          name: baseName,
          price: basePrice,
        },
        {
          id: `grp-${Date.now()}-2`,
          name: `${baseName} קבוצה 2`,
          price: basePrice,
        },
      ]);
    } else {
      setFormGroups((prev) => [
        ...prev,
        {
          id: `grp-${Date.now()}-${prev.length + 1}`,
          name: `${baseName} קבוצה ${prev.length + 1}`,
          price: basePrice,
        },
      ]);
    }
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

    const cleanedGroups = formGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        price: Math.max(0, Number.isFinite(g.price) ? g.price : 0),
      }))
      .filter((g) => g.name.length > 0);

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
        groups: cleanedGroups.length > 0 ? cleanedGroups : undefined,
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
        groups: cleanedGroups.length > 0 ? cleanedGroups : undefined,
      });
    }
    setFormError('');
    setIsFormOpen(false);
  };

  const handleSaveInlineGroup = (e: FormEvent) => {
    e.preventDefault();
    if (!activeKg || !inlineGroupName.trim()) return;
    const price = Number(inlineGroupPrice);
    if (inlineGroupPrice.trim() === '' || Number.isNaN(price) || price < 0) return;
    onAddGroupToKindergarten(activeKg.id, inlineGroupName.trim(), price);
    setInlineGroupName('');
    setInlineGroupPrice('');
    setShowInlineAddGroup(false);
  };

  const handleCommitEditGroup = (groupId: string) => {
    if (!activeKg || !editGroupName.trim()) return;
    const parsedPrice = Math.max(0, Number(editGroupPrice) || 0);
    const updatedGroups = activeGroups.map((g) =>
      g.id === groupId
        ? { ...g, name: editGroupName.trim(), price: parsedPrice }
        : g
    );
    onUpdateKindergarten({
      ...activeKg,
      groups: updatedGroups,
    });
    setEditingGroupId(null);
  };

  const handleDeleteGroup = (groupId: string) => {
    if (!activeKg || activeGroups.length <= 1) return;
    const updatedGroups = activeGroups.filter((g) => g.id !== groupId);
    onUpdateKindergarten({
      ...activeKg,
      groups: updatedGroups,
    });
    if (historyGroupFilter === groupId) setHistoryGroupFilter('all');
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
                  onClick={() => {
                    setSelectedKgId(kg.id);
                    setHistoryGroupFilter('all');
                    setShowInlineAddGroup(false);
                    setEditingGroupId(null);
                  }}
                  className={`p-4 transition-colors cursor-pointer flex items-start justify-between gap-4 ${
                    isSelected ? 'bg-[#ECFDF5]' : 'hover:bg-[#F4F7F2]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#3F4D44]">
                      <span className={`font-bold ${theme.text}`}>{kg.type}</span>
                      {kg.contactName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{kg.contactName}</span>
                        </>
                      )}
                      {kg.groups && kg.groups.length > 1 ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#0F764A] tabular-nums">
                            {kg.groups.length} קבוצות
                          </span>
                        </>
                      ) : (
                        typeof kg.defaultPrice === 'number' && kg.defaultPrice > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-[#0F764A] tabular-nums">
                              {formatShekels(kg.defaultPrice)}
                            </span>
                          </>
                        )
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-[#111C16] truncate">
                      {kg.name}
                    </h2>
                    {kg.groups && kg.groups.length > 1 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {kg.groups.map((g) => (
                          <span
                            key={g.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#CBD5CE] text-[11px] text-[#111C16]"
                          >
                            <span className="font-medium">{g.name}</span>
                            <span className="font-bold text-[#0F764A] tabular-nums">
                              {formatShekels(g.price)}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="space-y-1 text-xs text-[#3F4D44]">
                      {kg.phone && (
                        <div className="tabular-nums font-semibold text-[#111C16]">
                          {kg.phone}
                        </div>
                      )}
                      {history.broughtEntries.length > 0 ? (
                        <div className="text-[#0F764A] space-y-0.5 pt-0.5">
                          <div className="font-bold text-[11px]">חיות שכבר הובאו:</div>
                          <ul className="space-y-0.5">
                            {history.broughtEntries.map((entry, idx) => (
                              <li
                                key={`${entry.activityId}-${entry.animalId}-${idx}`}
                                className="text-[11px] flex items-center gap-1"
                              >
                                <span className="tabular-nums font-bold">
                                  {formatShortDateDDMM(entry.date)}
                                </span>
                                <span aria-hidden="true">-</span>
                                <span className={entry.isLastVisit ? 'font-bold text-[#064E3B]' : 'font-medium'}>
                                  {entry.name}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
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
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#5A665E]">{activeKg.type}</div>
                    <h2 className="font-display text-xl font-bold text-[#17211B]">
                      {activeKg.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEditForm(activeKg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg bg-white border border-[#CBD5CE] hover:border-[#0F764A] hover:bg-[#ECFDF5] text-[#111C16] text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                    <span>ערוך גן וקבוצות</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                  {activeKg.phone && sanitizePhoneForTel(activeKg.phone) && (
                    <a
                      href={`tel:${sanitizePhoneForTel(activeKg.phone)}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1D6B44] hover:underline tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{activeKg.phone}</span>
                    </a>
                  )}
                  {activeKg.phone && buildWhatsAppPhone(activeKg.phone) && (
                    <a
                      href={`https://wa.me/${buildWhatsAppPhone(activeKg.phone)}`}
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

              {/* Groups & Per-Group Separate Pricing inside the Kindergarten Unit */}
              <div className="p-4 md:p-5 border-b border-[#E3E7DF] bg-[#FAFBF9] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#111C16]">
                    קבוצות ומחירים ב{activeKg.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowInlineAddGroup((v) => !v);
                      if (!showInlineAddGroup) {
                        setInlineGroupName(`${activeKg.name} קבוצה ${activeGroups.length + 1}`);
                        setInlineGroupPrice(String(activeKg.defaultPrice || ''));
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg bg-[#ECFDF5] border border-[#0F764A] text-[#064E3B] hover:bg-[#D1FAE5] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showInlineAddGroup ? 'ביטול' : 'הוסף קבוצה'}</span>
                  </button>
                </div>

                <div className="rounded-xl bg-white border border-[#CBD5CE] overflow-hidden">
                  <div className="px-3 py-2 bg-[#F4F7F2] border-b border-[#CBD5CE] grid grid-cols-12 gap-2 text-[11px] font-bold text-[#3F4D44]">
                    <span className="col-span-1 text-center">#</span>
                    <span className="col-span-6">שם הקבוצה</span>
                    <span className="col-span-3 text-left">מחיר</span>
                    <span className="col-span-2 text-center">פעולות</span>
                  </div>

                  <div className="divide-y divide-[#E2E8E3]">
                    {activeGroupTotals.map(({ group, sessionsCount, total }, idx) => (
                      <div key={group.id} className="p-3">
                        {editingGroupId === group.id ? (
                          <div className="space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                value={editGroupName}
                                onChange={(e) => setEditGroupName(e.target.value)}
                                aria-label="עריכת שם קבוצה"
                                className="sm:col-span-2 min-h-[38px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs"
                              />
                              <input
                                type="number"
                                min={0}
                                step={10}
                                dir="ltr"
                                value={editGroupPrice}
                                onChange={(e) => setEditGroupPrice(e.target.value)}
                                aria-label="עריכת מחיר קבוצה"
                                className="min-h-[38px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                              />
                            </div>
                            <div className="flex items-center gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() => setEditingGroupId(null)}
                                className="px-2.5 py-1 text-xs rounded-md border border-[#CBD5CE] text-[#3F4D44] cursor-pointer"
                              >
                                ביטול
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCommitEditGroup(group.id)}
                                className="px-3 py-1 text-xs font-bold rounded-md bg-[#0F764A] text-white cursor-pointer"
                              >
                                שמור קבוצה
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-1 flex justify-center">
                              <span className="w-5 h-5 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#0F764A] text-[11px] font-bold tabular-nums flex items-center justify-center">
                                {idx + 1}
                              </span>
                            </div>
                            <div className="col-span-6 min-w-0">
                              <div className="text-xs font-bold text-[#111C16] break-words">
                                {group.name}
                              </div>
                              <div className="text-[11px] text-[#5A665E] tabular-nums">
                                {sessionsCount} פעילויות · מצטבר: {formatShekels(total)}
                              </div>
                            </div>
                            <div className="col-span-3 text-left text-xs font-bold text-[#0F764A] tabular-nums">
                              {formatShekels(group.price)}
                            </div>
                            <div className="col-span-2 flex items-center justify-center gap-1">
                              <button
                                type="button"
                                aria-label={`ערוך קבוצה ${group.name}`}
                                onClick={() => {
                                  setEditingGroupId(group.id);
                                  setEditGroupName(group.name);
                                  setEditGroupPrice(String(group.price));
                                }}
                                className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-md border border-[#CBD5CE] text-[#3F4D44] hover:text-[#111C16] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {activeGroups.length > 1 && (
                                <button
                                  type="button"
                                  aria-label={`מחק קבוצה ${group.name}`}
                                  onClick={() => handleDeleteGroup(group.id)}
                                  className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded-md border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Summary footer summing all groups */}
                  <div className="px-3 py-2.5 bg-[#ECFDF5] border-t border-[#CBD5CE] space-y-1 text-xs font-bold text-[#064E3B]">
                    <div className="flex items-center justify-between gap-2">
                      <span>סה״כ מחיר לכל {activeGroups.length} הקבוצות (ביקור מלא):</span>
                      <span className="tabular-nums text-sm">
                        {formatShekels(
                          activeGroups.reduce((sum, g) => sum + (g.price || 0), 0)
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#065F46]">
                      <span>סה״כ מצטבר מכל הפעילויות:</span>
                      <span className="tabular-nums">
                        {formatShekels(
                          activeGroupTotals.reduce((sum, row) => sum + row.total, 0)
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {showInlineAddGroup && (
                  <form
                    onSubmit={handleSaveInlineGroup}
                    className="p-3 rounded-xl bg-white border-2 border-[#0F764A]/30 space-y-2"
                  >
                    <input
                      type="text"
                      required
                      value={inlineGroupName}
                      onChange={(e) => setInlineGroupName(e.target.value)}
                      placeholder="שם הקבוצה (לדוגמה: גן תמר קבוצה א גיל 6)"
                      className="w-full min-h-[38px] px-3 py-1.5 border border-[#CBD5CE] rounded-lg text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        required
                        min={0}
                        step={10}
                        dir="ltr"
                        value={inlineGroupPrice}
                        onChange={(e) => setInlineGroupPrice(e.target.value)}
                        placeholder="מחיר ₪"
                        className="flex-1 min-h-[38px] px-3 py-1.5 border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 min-h-[38px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-xs font-bold rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        הוסף קבוצה
                      </button>
                    </div>
                  </form>
                )}
              </div>

              <div className="p-4 md:p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#17211B] flex items-center gap-2">
                  <History className="w-4 h-4 text-[#1D6B44]" aria-hidden="true" />
                  <span>רשימת החיות שכבר הובאו למקום זה</span>
                </h3>

                {activeGroups.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHistoryGroupFilter('all')}
                      className={`px-2.5 py-1 min-h-[32px] rounded-lg text-xs font-semibold border cursor-pointer ${
                        historyGroupFilter === 'all'
                          ? 'bg-[#0F764A] border-[#0F764A] text-white'
                          : 'bg-white border-[#CBD5CE] text-[#3F4D44]'
                      }`}
                    >
                      כל הקבוצות
                    </button>
                    {activeGroups.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setHistoryGroupFilter(g.id)}
                        className={`px-2.5 py-1 min-h-[32px] rounded-lg text-xs font-semibold border cursor-pointer ${
                          historyGroupFilter === g.id
                            ? 'bg-[#0F764A] border-[#0F764A] text-white'
                            : 'bg-white border-[#CBD5CE] text-[#3F4D44]'
                        }`}
                      >
                        {g.name}
                      </button>
                    ))}
                  </div>
                )}

                {activeHistory && (
                  <BroughtAnimalsList
                    title={`חיות שכבר הובאו`}
                    history={activeHistory}
                    showGroupTag={activeGroups.length > 1 && historyGroupFilter === 'all'}
                    emptyText={`עדיין לא נרשמו פעילויות עם חיות עבור ${activeKg.name}.`}
                    onRemoveAnimal={(animalId, sessionId) =>
                      onRemoveAnimalFromHistory(
                        activeKg.id,
                        animalId,
                        scopedGroupId,
                        sessionId
                      )
                    }
                    onClearAll={() => onClearAnimalHistory(activeKg.id, scopedGroupId)}
                  />
                )}

                {activeHistory && activeHistory.recentVisits.length > 0 && (
                  <div className="divide-y divide-[#E3E7DF] border border-[#E3E7DF] rounded-lg overflow-hidden">
                    {[...activeHistory.recentVisits].reverse().map((visit, idx, arr) => {
                      const isLast = idx === arr.length - 1;
                      return (
                        <div
                          key={visit.activityId}
                          className="p-3 flex flex-col gap-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="tabular-nums text-[#5A665E]">
                              {formatFullDateDDMMYYYY(visit.date)} · {visit.startTime}
                              {visit.groupName && visit.groupName !== activeKg.name
                                ? ` · ${visit.groupName}`
                                : ''}
                            </span>
                            {isLast && (
                              <span className="text-[11px] font-bold text-[#B45309]">
                                ביקור אחרון
                              </span>
                            )}
                          </div>
                          <ul className="space-y-1">
                            {visit.animalIds.map((aniId, aIdx) => {
                              const aniName = visit.animalNames[aIdx] || 'חיה';
                              return (
                                <li
                                  key={`${visit.activityId}-${aniId}-${aIdx}`}
                                  className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#17211B]"
                                >
                                  <span className="inline-flex items-center gap-1.5 font-semibold">
                                    <PawPrint
                                      className="w-3.5 h-3.5 text-[#1D6B44] shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="tabular-nums font-bold text-[#0F764A]">
                                      {formatShortDateDDMM(visit.date)}
                                    </span>
                                    <span aria-hidden="true">-</span>
                                    <span>{aniName}</span>
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`הסר את ${aniName} מביקור ${formatFullDateDDMMYYYY(visit.date)}`}
                                    onClick={() =>
                                      onRemoveAnimalFromHistory(
                                        activeKg.id,
                                        aniId,
                                        undefined,
                                        visit.activityId
                                      )
                                    }
                                    className="min-w-[22px] min-h-[22px] flex items-center justify-center rounded text-[#5A665E] hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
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
          <div className="bg-white w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-[#E3E7DF] overflow-hidden">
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

              {/* Optional Multiple Groups / Classes inside the Kindergarten */}
              <div className="p-3.5 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#111C16]">
                      קבוצות / כיתות (לא חובה)
                    </div>
                    <p className="text-[11px] text-[#3F4D44]">
                      ברירת המחדל היא קבוצה אחת בשם הגן. הוסיפי קבוצה לכל כיתה עם מחיר נפרד.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddGroupInModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[36px] rounded-lg bg-white border border-[#0F764A] text-[#0F764A] hover:bg-[#ECFDF5] text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>הוסף קבוצה</span>
                  </button>
                </div>

                {formGroups.length > 0 && (
                  <div className="rounded-xl bg-white border border-[#CBD5CE] overflow-hidden">
                    <div className="px-3 py-1.5 bg-[#FAFBF9] border-b border-[#CBD5CE] flex items-center gap-2 text-[11px] font-bold text-[#3F4D44]">
                      <span className="w-6 text-center shrink-0">#</span>
                      <span className="flex-1">שם הקבוצה</span>
                      <span className="w-24 text-right">מחיר ₪</span>
                      <span className="w-9 shrink-0" />
                    </div>
                    <div className="divide-y divide-[#E2E8E3]">
                      {formGroups.map((g, idx) => (
                        <div key={g.id} className="p-2 flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#0F764A] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={g.name}
                            aria-label={`שם קבוצה ${idx + 1}`}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFormGroups((prev) =>
                                prev.map((item) =>
                                  item.id === g.id ? { ...item, name: val } : item
                                )
                              );
                            }}
                            placeholder={`שם קבוצה ${idx + 1}`}
                            className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 bg-white border border-[#CBD5CE] rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            step={10}
                            dir="ltr"
                            value={g.price}
                            aria-label={`מחיר קבוצה ${idx + 1}`}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              setFormGroups((prev) =>
                                prev.map((item) =>
                                  item.id === g.id ? { ...item, price: val } : item
                                )
                              );
                            }}
                            placeholder="מחיר ₪"
                            className="w-24 min-h-[38px] px-2.5 py-1 bg-white border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                          />
                          <button
                            type="button"
                            aria-label={`הסר קבוצה ${g.name}`}
                            onClick={() =>
                              setFormGroups((prev) =>
                                prev.filter((item) => item.id !== g.id)
                              )
                            }
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#CBD5CE] bg-white text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="px-3 py-2 bg-[#ECFDF5] border-t border-[#CBD5CE] flex items-center justify-between text-xs font-bold text-[#064E3B]">
                      <span>סה״כ מחיר לכל {formGroups.length} הקבוצות:</span>
                      <span className="tabular-nums text-sm">
                        {formatShekels(
                          formGroups.reduce((sum, g) => sum + (g.price || 0), 0)
                        )}
                      </span>
                    </div>
                  </div>
                )}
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
