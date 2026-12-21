import { Check, Edit3, Plus, Repeat, Trash2, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ActivitySession,
  ActivityStatus,
  ActivityType,
  Animal,
  Kindergarten,
  KindergartenGroup,
} from '../types';
import {
  formatShekels,
  formatShortDateDDMM,
  getEffectiveGroups,
  getKindergartenAnimalHistory,
  getRemainingWeekdaysInMonth,
  getSessionGroups,
  HEBREW_DAYS_FULL,
  parseIsoDate,
} from '../utils/scheduleHelpers';
import { BroughtAnimalsList } from './BroughtAnimalsList';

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
  onUpdateKindergarten: (kg: Kindergarten) => void;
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
  onUpdateKindergarten,
  onAddGroupToKindergarten,
  onRemoveAnimalFromHistory,
  onClearAnimalHistory,
}: ActivityModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const initialKgId = editingSession?.kindergartenId || kindergartens[0]?.id || '';
  const initialKg = kindergartens.find((k) => k.id === initialKgId);
  const initialGroups = editingSession
    ? getSessionGroups(editingSession, initialKg)
    : getEffectiveGroups(initialKg);
  const initialGroupsSum = initialGroups.reduce(
    (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
    0
  );

  const [date, setDate] = useState(editingSession?.date || initialDate);
  const [startTime, setStartTime] = useState(editingSession?.startTime || '09:00');
  const [endTime, setEndTime] = useState(editingSession?.endTime || '09:45');
  const [kindergartenId, setKindergartenId] = useState(initialKgId);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(
    initialGroups.length > 0 ? initialGroups.map((g) => g.id) : ['default']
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
    if (initialGroupsSum > 0) {
      return String(initialGroupsSum);
    }
    return typeof initialKg?.defaultPrice === 'number'
      ? String(initialKg.defaultPrice)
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
  const [newKgAddress, setNewKgAddress] = useState('');
  const [newKgNotes, setNewKgNotes] = useState('');
  const [newKgPrice, setNewKgPrice] = useState('');
  const [newKgGroups, setNewKgGroups] = useState<KindergartenGroup[]>([]);

  // Inline full edit kindergarten & groups state
  const [showEditKgForm, setShowEditKgForm] = useState(false);
  const [editKgName, setEditKgName] = useState('');
  const [editKgType, setEditKgType] = useState<ActivityType>('גן ילדים');
  const [editKgPhone, setEditKgPhone] = useState('');
  const [editKgContact, setEditKgContact] = useState('');
  const [editKgAddress, setEditKgAddress] = useState('');
  const [editKgNotes, setEditKgNotes] = useState('');
  const [editKgPrice, setEditKgPrice] = useState('');
  const [editKgGroups, setEditKgGroups] = useState<KindergartenGroup[]>([]);

  // Inline add-group state
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupPrice, setNewGroupPrice] = useState('');

  const [formError, setFormError] = useState('');

  const animalsMap = useMemo(() => {
    const map: Record<string, Animal> = {};
    for (const a of animals) map[a.id] = a;
    return map;
  }, [animals]);

  const selectedKg = kindergartens.find((k) => k.id === kindergartenId);
  const availableGroups = useMemo(
    () => getEffectiveGroups(selectedKg),
    [selectedKg]
  );
  const selectedGroups = useMemo(() => {
    const matched = availableGroups.filter((g) => selectedGroupIds.includes(g.id));
    if (matched.length > 0) return matched;
    return availableGroups[0] ? [availableGroups[0]] : [];
  }, [availableGroups, selectedGroupIds]);

  const activeGroup = selectedGroups.length === 1 ? selectedGroups[0] : null;
  const selectedGroupsSum = useMemo(
    () =>
      selectedGroups.reduce(
        (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
        0
      ),
    [selectedGroups]
  );
  const allGroupsSum = useMemo(
    () =>
      availableGroups.reduce(
        (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
        0
      ),
    [availableGroups]
  );
  const allGroupsSelected =
    availableGroups.length > 1 && selectedGroups.length === availableGroups.length;

  const history = useMemo(() => {
    if (!kindergartenId) return null;
    return getKindergartenAnimalHistory(
      kindergartenId,
      allSessions,
      animalsMap,
      date,
      editingSession?.id,
      activeGroup?.id,
      selectedKg
    );
  }, [
    kindergartenId,
    allSessions,
    animalsMap,
    date,
    editingSession?.id,
    activeGroup?.id,
    selectedKg,
  ]);

  const remainingDates = useMemo(() => {
    if (!date) return [];
    return getRemainingWeekdaysInMonth(date);
  }, [date]);

  const dayOfWeekName = useMemo(() => {
    if (!date) return '';
    return HEBREW_DAYS_FULL[parseIsoDate(date).getDay()];
  }, [date]);

  const activeAnimals = animals.filter((a) => a.active);
  const displayScopeName = useMemo(() => {
    if (!selectedKg) return '';
    if (selectedGroups.length > 1) {
      return `${selectedKg.name} (${selectedGroups.length} קבוצות)`;
    }
    if (!activeGroup || activeGroup.name === selectedKg.name) {
      return selectedKg.name;
    }
    return `${selectedKg.name} (${activeGroup.name})`;
  }, [selectedKg, selectedGroups.length, activeGroup]);

  const applySelectedGroups = (nextGroups: KindergartenGroup[]) => {
    if (nextGroups.length === 0) return;
    setSelectedGroupIds(nextGroups.map((g) => g.id));
    const sum = nextGroups.reduce(
      (acc, g) => acc + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
      0
    );
    setPriceText(String(sum));
  };

  const toggleGroupInSelection = (group: KindergartenGroup) => {
    const isIncluded = selectedGroups.some((g) => g.id === group.id);
    if (isIncluded) {
      if (selectedGroups.length <= 1) return; // keep at least 1 group selected
      applySelectedGroups(selectedGroups.filter((g) => g.id !== group.id));
    } else {
      const nextIds = new Set([...selectedGroups.map((g) => g.id), group.id]);
      applySelectedGroups(availableGroups.filter((g) => nextIds.has(g.id)));
    }
  };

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
    const cleanedGroups = newKgGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        price: Math.max(0, Number.isFinite(g.price) ? g.price : 0),
      }))
      .filter((g) => g.name.length > 0);
    const created = onCreateQuickKindergarten({
      name: newKgName.trim(),
      type: newKgType,
      phone: newKgPhone.trim(),
      contactName: newKgContact.trim(),
      address: newKgAddress.trim() || undefined,
      notes: newKgNotes.trim() || undefined,
      defaultPrice: parsedDefaultPrice,
      groups: cleanedGroups.length > 0 ? cleanedGroups : undefined,
    });
    setKindergartenId(created.id);
    if (cleanedGroups.length > 0) {
      setSelectedGroupIds(cleanedGroups.map((g) => g.id));
      const allSum = cleanedGroups.reduce((acc, g) => acc + g.price, 0);
      setPriceText(String(allSum));
    } else {
      setSelectedGroupIds(['default']);
      setPriceText(String(parsedDefaultPrice));
    }
    setShowNewKgForm(false);
    setNewKgName('');
    setNewKgPhone('');
    setNewKgContact('');
    setNewKgAddress('');
    setNewKgNotes('');
    setNewKgPrice('');
    setNewKgGroups([]);
    setFormError('');
  };

  const openEditSelectedKg = () => {
    if (!selectedKg) return;
    const baseGroups = getEffectiveGroups(selectedKg);
    setEditKgName(selectedKg.name);
    setEditKgType(selectedKg.type);
    setEditKgPhone(selectedKg.phone || '');
    setEditKgContact(selectedKg.contactName || '');
    setEditKgAddress(selectedKg.address || '');
    setEditKgNotes(selectedKg.notes || '');
    setEditKgPrice(
      typeof selectedKg.defaultPrice === 'number' ? String(selectedKg.defaultPrice) : '0'
    );
    setEditKgGroups(baseGroups.map((g) => ({ ...g })));
    setShowNewKgForm(false);
    setShowNewGroupForm(false);
    setShowEditKgForm(true);
    setFormError('');
  };

  const handleAddGroupToList = (
    list: KindergartenGroup[],
    setter: (next: KindergartenGroup[]) => void,
    baseName: string,
    basePriceText: string
  ) => {
    const safeName = baseName.trim() || 'גן';
    const basePrice =
      basePriceText.trim() !== '' && !Number.isNaN(Number(basePriceText))
        ? Math.max(0, Number(basePriceText))
        : 0;
    if (list.length === 0) {
      setter([
        { id: `grp-${Date.now()}-1`, name: safeName, price: basePrice },
        { id: `grp-${Date.now()}-2`, name: `${safeName} קבוצה 2`, price: basePrice },
      ]);
    } else {
      setter([
        ...list,
        {
          id: `grp-${Date.now()}-${list.length + 1}`,
          name: `${safeName} קבוצה ${list.length + 1}`,
          price: basePrice,
        },
      ]);
    }
  };

  const handleSaveEditKg = () => {
    if (!selectedKg) return;
    if (
      !editKgName.trim() ||
      !editKgPhone.trim() ||
      !editKgContact.trim() ||
      editKgPrice.trim() === '' ||
      Number.isNaN(Number(editKgPrice)) ||
      Number(editKgPrice) < 0
    ) {
      setFormError('יש למלא שם, סוג, טלפון, איש קשר ומחיר בסיס תקין.');
      return;
    }
    const parsedPrice = Math.max(0, Number(editKgPrice));
    const cleanedGroups = editKgGroups
      .map((g) => ({
        ...g,
        name: g.name.trim(),
        price: Math.max(0, Number.isFinite(g.price) ? g.price : 0),
      }))
      .filter((g) => g.name.length > 0);
    const keepGroups =
      cleanedGroups.length > 1 ||
      (cleanedGroups.length === 1 && cleanedGroups[0].name !== editKgName.trim())
        ? cleanedGroups
        : cleanedGroups.length === 1 && selectedKg.groups?.length
        ? cleanedGroups
        : undefined;
    const updatedKg: Kindergarten = {
      ...selectedKg,
      name: editKgName.trim(),
      type: editKgType,
      phone: editKgPhone.trim(),
      contactName: editKgContact.trim(),
      address: editKgAddress.trim() || undefined,
      notes: editKgNotes.trim() || undefined,
      defaultPrice: parsedPrice,
      groups: keepGroups,
    };
    onUpdateKindergarten(updatedKg);
    const prevGroupsCount = getEffectiveGroups(selectedKg).length;
    const updatedGroups = getEffectiveGroups(updatedKg);
    const matchedGroups = updatedGroups.filter((g) => selectedGroupIds.includes(g.id));
    if (updatedGroups.length > prevGroupsCount || (!editingSession && updatedGroups.length > 1)) {
      setSelectedGroupIds(updatedGroups.map((g) => g.id));
      const sum = updatedGroups.reduce((acc, g) => acc + (g.price || 0), 0);
      setPriceText(String(sum));
    } else if (matchedGroups.length > 0) {
      setSelectedGroupIds(matchedGroups.map((g) => g.id));
      const sum = matchedGroups.reduce((acc, g) => acc + (g.price || 0), 0);
      setPriceText(String(sum));
    } else if (updatedGroups[0]) {
      setSelectedGroupIds([updatedGroups[0].id]);
      setPriceText(String(updatedGroups[0].price));
    } else {
      setPriceText(String(parsedPrice));
    }
    setShowEditKgForm(false);
    setFormError('');
  };

  const handleQuickCreateGroup = () => {
    if (!selectedKg) return;
    if (
      !newGroupName.trim() ||
      newGroupPrice.trim() === '' ||
      Number.isNaN(Number(newGroupPrice)) ||
      Number(newGroupPrice) < 0
    ) {
      setFormError('יש למלא שם קבוצה ומחיר תקין (₪).');
      return;
    }
    const parsedPrice = Math.max(0, Number(newGroupPrice));
    const createdGroup = onAddGroupToKindergarten(
      selectedKg.id,
      newGroupName.trim(),
      parsedPrice
    );
    if (createdGroup) {
      setSelectedGroupIds([createdGroup.id]);
      setPriceText(String(createdGroup.price));
    }
    setShowNewGroupForm(false);
    setNewGroupName('');
    setNewGroupPrice('');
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

    const hasCustomGroups =
      Array.isArray(selectedKg?.groups) && selectedKg!.groups!.length > 0;
    const validSelected = hasCustomGroups
      ? selectedGroups.filter((g) => g.id !== 'default')
      : [];
    const savedGroupIds = validSelected.length > 0 ? validSelected.map((g) => g.id) : undefined;
    const savedGroupNames =
      validSelected.length > 0 ? validSelected.map((g) => g.name) : undefined;
    const savedGroupId = validSelected.length === 1 ? validSelected[0].id : undefined;
    const savedGroupName =
      validSelected.length === 1
        ? validSelected[0].name
        : validSelected.length > 1 && selectedKg
        ? `${selectedKg.name} (${validSelected.length} קבוצות)`
        : undefined;

    onSave(
      {
        date,
        startTime,
        endTime,
        kindergartenId,
        groupId: savedGroupId,
        groupName: savedGroupName,
        groupIds: savedGroupIds,
        groupNames: savedGroupNames,
        animalsBrought,
        status,
        price: parsedPrice,
        notes: notes.trim() || undefined,
      },
      datesToCreate,
      editingSession?.id
    );
  };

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
                  setShowEditKgForm(false);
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

            {!showNewKgForm && !showEditKgForm ? (
              <div className="space-y-3">
                <div className="flex items-stretch gap-2">
                  <select
                    id="kg-select"
                    value={kindergartenId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setKindergartenId(nextId);
                      const chosen = kindergartens.find((k) => k.id === nextId);
                      const effGroups = getEffectiveGroups(chosen);
                      setSelectedGroupIds(
                        effGroups.length > 0 ? effGroups.map((g) => g.id) : ['default']
                      );
                      setShowNewGroupForm(false);
                      if (!editingSession) {
                        if (effGroups.length > 0) {
                          const total = effGroups.reduce(
                            (acc, g) =>
                              acc + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
                            0
                          );
                          setPriceText(String(total));
                        } else if (chosen?.defaultPrice !== undefined) {
                          setPriceText(String(chosen.defaultPrice));
                        }
                      }
                    }}
                    className="flex-1 min-w-0 min-h-[44px] px-3 py-2 bg-white border border-[#E3E7DF] rounded-lg text-sm text-[#17211B] focus:outline-none focus:border-[#1D6B44]"
                  >
                    {kindergartens.map((kg) => (
                      <option key={kg.id} value={kg.id}>
                        {kg.name} ({kg.type}) {kg.phone ? `— ${kg.phone}` : ''}
                      </option>
                    ))}
                  </select>
                  {selectedKg && (
                    <button
                      type="button"
                      onClick={openEditSelectedKg}
                      aria-label={`ערוך פרטי ${selectedKg.name} וקבוצותיו`}
                      className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg bg-white border border-[#CBD5CE] hover:border-[#0F764A] hover:bg-[#ECFDF5] text-[#111C16] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                      <span>ערוך גן</span>
                    </button>
                  )}
                </div>

                {/* Ordered Group / Class Multi-Selector & Separate Pricing inside selected Kindergarten */}
                {selectedKg && (
                  <div className="rounded-xl bg-[#F4F7F2] border border-[#CBD5CE] overflow-hidden">
                    <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5CE]">
                      <span className="text-xs font-bold text-[#111C16]">
                        קבוצות ומחירים ב{selectedKg.name}:
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {availableGroups.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              if (allGroupsSelected) {
                                applySelectedGroups([availableGroups[0]]);
                              } else {
                                applySelectedGroups(availableGroups);
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg border text-xs font-bold cursor-pointer ${
                              allGroupsSelected
                                ? 'bg-[#0F764A] border-[#0F764A] text-white'
                                : 'bg-[#ECFDF5] border-[#0F764A] text-[#064E3B] hover:bg-[#D1FAE5]'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {allGroupsSelected
                                ? 'נבחרו כל הקבוצות'
                                : `בחר הכל (${availableGroups.length}) — ${formatShekels(allGroupsSum)}`}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={openEditSelectedKg}
                          className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-white border border-[#CBD5CE] hover:border-[#0F764A] text-[#111C16] text-xs font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3 text-[#0F764A]" aria-hidden="true" />
                          <span>ערוך קבוצות</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowNewGroupForm((v) => !v);
                            if (!showNewGroupForm) {
                              setNewGroupName(
                                `${selectedKg.name} קבוצה ${availableGroups.length + 1}`
                              );
                              setNewGroupPrice(String(selectedKg.defaultPrice || 0));
                            }
                            setFormError('');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-white border border-[#0F764A] text-[#0F764A] hover:bg-[#ECFDF5] text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{showNewGroupForm ? 'ביטול' : 'הוסף קבוצה'}</span>
                        </button>
                      </div>
                    </div>

                    {availableGroups.length > 1 && (
                      <div className="px-3 py-1.5 bg-[#FFFBEB] border-b border-[#FCD34D]/60 text-[11px] font-medium text-[#78350F]">
                        סמני ✓ ליד כל קבוצה הכלולה בביקור זה, או לחצי על &quot;בחר הכל&quot; כדי לסכם את כל הקבוצות יחד.
                      </div>
                    )}

                    <div className="divide-y divide-[#DDE4DE] bg-white">
                      {availableGroups.map((grp, idx) => {
                        const isChosen = selectedGroups.some((g) => g.id === grp.id);
                        return (
                          <div
                            key={grp.id}
                            className={`w-full min-h-[44px] px-2.5 py-1.5 text-xs transition-colors flex items-center gap-2 ${
                              isChosen
                                ? 'bg-[#0F764A] text-white font-bold'
                                : 'bg-white text-[#111C16] hover:bg-[#ECFDF5]/60 font-semibold'
                            }`}
                          >
                            {availableGroups.length > 1 && (
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={isChosen}
                                aria-label={`כלול את ${grp.name}`}
                                onClick={() => toggleGroupInSelection(grp)}
                                className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                                  isChosen
                                    ? 'bg-[#FDE047] border-[#FDE047] text-[#064E3B]'
                                    : 'bg-white border-[#8C9890] text-transparent hover:border-[#0F764A]'
                                }`}
                              >
                                <Check className="w-4 h-4 stroke-[3]" aria-hidden="true" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => applySelectedGroups([grp])}
                              className="flex-1 min-w-0 flex items-center justify-between gap-2 text-right cursor-pointer py-1"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-5 h-5 rounded-md text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 ${
                                    isChosen
                                      ? 'bg-white/20 text-white'
                                      : 'bg-[#F4F7F2] text-[#0F764A] border border-[#CBD5CE]'
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                                <span className="truncate">{grp.name}</span>
                              </span>
                              <span
                                className={`tabular-nums font-bold shrink-0 ${
                                  isChosen ? 'text-[#FDE047]' : 'text-[#0F764A]'
                                }`}
                              >
                                {formatShekels(grp.price)}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {availableGroups.length > 1 && (
                      <div className="px-3 py-2 bg-[#ECFDF5] border-t border-[#CBD5CE] space-y-0.5 text-xs font-bold text-[#064E3B]">
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            סה״כ נבחרו ({selectedGroups.length} מתוך {availableGroups.length} קבוצות):
                          </span>
                          <span className="tabular-nums text-sm">
                            {formatShekels(selectedGroupsSum)}
                          </span>
                        </div>
                        {!allGroupsSelected && (
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#065F46]">
                            <span>סה״כ לכל {availableGroups.length} הקבוצות:</span>
                            <span className="tabular-nums">{formatShekels(allGroupsSum)}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {showNewGroupForm && (
                      <div className="p-3 bg-[#FAFBF9] border-t border-[#CBD5CE] space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                            placeholder="שם הקבוצה (לדוגמה: גן תמר קבוצה א גיל 6)"
                            className="sm:col-span-2 min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            step={10}
                            dir="ltr"
                            value={newGroupPrice}
                            onChange={(e) => setNewGroupPrice(e.target.value)}
                            placeholder="מחיר ₪"
                            className="min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleQuickCreateGroup}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-xs font-bold rounded-lg cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>שמור ובחר קבוצה זו</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : showEditKgForm && selectedKg ? (
              <div className="p-3.5 rounded-xl bg-[#F4F7F2] border-2 border-[#0F764A]/35 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#064E3B]">
                    עריכת פרטי {selectedKg.name} והקבוצות שלו
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditKgForm(false);
                      setFormError('');
                    }}
                    className="text-xs font-semibold text-[#5A665E] hover:text-[#111C16] cursor-pointer"
                  >
                    ביטול
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      {TYPE_FORM_COPY[editKgType].nameLabel}
                    </label>
                    <input
                      type="text"
                      value={editKgName}
                      onChange={(e) => setEditKgName(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      סוג מסגרת *
                    </label>
                    <select
                      value={editKgType}
                      onChange={(e) => setEditKgType(e.target.value as ActivityType)}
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
                      value={editKgPhone}
                      onChange={(e) => setEditKgPhone(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      איש קשר / גננת *
                    </label>
                    <input
                      type="text"
                      value={editKgContact}
                      onChange={(e) => setEditKgContact(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      כתובת
                    </label>
                    <input
                      type="text"
                      value={editKgAddress}
                      onChange={(e) => setEditKgAddress(e.target.value)}
                      placeholder="רחוב ומספר"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      מחיר קבוע לפעילות (₪) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      dir="ltr"
                      value={editKgPrice}
                      onChange={(e) => setEditKgPrice(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm text-right tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      הערות קבועות
                    </label>
                    <input
                      type="text"
                      value={editKgNotes}
                      onChange={(e) => setEditKgNotes(e.target.value)}
                      placeholder="גילאי ילדים, שער כניסה וכו׳"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                </div>

                {/* Ordered Groups & Separate Pricing inside Edit Form */}
                <div className="rounded-xl bg-white border border-[#CBD5CE] overflow-hidden">
                  <div className="px-3 py-2 bg-[#FAFBF9] border-b border-[#CBD5CE] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111C16]">
                      קבוצות ומחירים ({editKgGroups.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddGroupToList(
                          editKgGroups,
                          setEditKgGroups,
                          editKgName,
                          editKgPrice
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-[#ECFDF5] border border-[#0F764A] text-[#064E3B] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>הוסף קבוצה</span>
                    </button>
                  </div>

                  <div className="divide-y divide-[#E2E8E3]">
                    {editKgGroups.map((grp, idx) => (
                      <div key={grp.id} className="p-2.5 flex items-center gap-2">
                        <span className="w-6 h-6 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#0F764A] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={grp.name}
                          aria-label={`שם קבוצה ${idx + 1}`}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditKgGroups((prev) =>
                              prev.map((item) =>
                                item.id === grp.id ? { ...item, name: val } : item
                              )
                            );
                          }}
                          placeholder={`שם קבוצה ${idx + 1}`}
                          className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          step={10}
                          dir="ltr"
                          value={grp.price}
                          aria-label={`מחיר קבוצה ${idx + 1}`}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditKgGroups((prev) =>
                              prev.map((item) =>
                                item.id === grp.id ? { ...item, price: val } : item
                              )
                            );
                          }}
                          placeholder="מחיר ₪"
                          className="w-24 min-h-[38px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                        />
                        {editKgGroups.length > 1 && (
                          <button
                            type="button"
                            aria-label={`הסר קבוצה ${grp.name}`}
                            onClick={() =>
                              setEditKgGroups((prev) =>
                                prev.filter((item) => item.id !== grp.id)
                              )
                            }
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="px-3 py-2 bg-[#ECFDF5] border-t border-[#CBD5CE] flex items-center justify-between text-xs font-bold text-[#064E3B]">
                    <span>סה״כ מחיר לכל {editKgGroups.length} הקבוצות:</span>
                    <span className="tabular-nums">
                      {formatShekels(
                        editKgGroups.reduce((sum, g) => sum + (g.price || 0), 0)
                      )}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditKgForm(false);
                      setFormError('');
                    }}
                    className="px-3.5 py-2 min-h-[40px] bg-white border border-[#CBD5CE] text-[#3F4D44] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    ביטול
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEditKg}
                    className="px-4 py-2 min-h-[40px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    שמור שינויי גן וקבוצות
                  </button>
                </div>
              </div>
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
                  <div>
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
                  <div>
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      כתובת (לא חובה)
                    </label>
                    <input
                      type="text"
                      value={newKgAddress}
                      onChange={(e) => setNewKgAddress(e.target.value)}
                      placeholder="רחוב ומספר"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#17211B] mb-1">
                      הערות קבועות (לא חובה)
                    </label>
                    <input
                      type="text"
                      value={newKgNotes}
                      onChange={(e) => setNewKgNotes(e.target.value)}
                      placeholder="גילאי ילדים, שער כניסה וכו׳"
                      className="w-full min-h-[40px] px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[#CBD5CE] overflow-hidden">
                  <div className="px-3 py-2 bg-[#FAFBF9] border-b border-[#CBD5CE] flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#111C16]">
                      קבוצות / כיתות (לא חובה)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddGroupToList(
                          newKgGroups,
                          setNewKgGroups,
                          newKgName,
                          newKgPrice
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-lg bg-[#ECFDF5] border border-[#0F764A] text-[#064E3B] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>הוסף קבוצה</span>
                    </button>
                  </div>
                  {newKgGroups.length > 0 && (
                    <>
                      <div className="divide-y divide-[#E2E8E3]">
                        {newKgGroups.map((grp, idx) => (
                          <div key={grp.id} className="p-2.5 flex items-center gap-2">
                            <span className="w-6 h-6 rounded-md bg-[#F4F7F2] border border-[#CBD5CE] text-[#0F764A] text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <input
                              type="text"
                              value={grp.name}
                              onChange={(e) => {
                                const val = e.target.value;
                                setNewKgGroups((prev) =>
                                  prev.map((item) =>
                                    item.id === grp.id ? { ...item, name: val } : item
                                  )
                                );
                              }}
                              placeholder={`שם קבוצה ${idx + 1}`}
                              className="flex-1 min-w-0 min-h-[36px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs"
                            />
                            <input
                              type="number"
                              min={0}
                              step={10}
                              dir="ltr"
                              value={grp.price}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setNewKgGroups((prev) =>
                                  prev.map((item) =>
                                    item.id === grp.id ? { ...item, price: val } : item
                                  )
                                );
                              }}
                              placeholder="מחיר ₪"
                              className="w-24 min-h-[36px] px-2.5 py-1 border border-[#CBD5CE] rounded-lg text-xs text-right tabular-nums"
                            />
                            <button
                              type="button"
                              aria-label={`הסר קבוצה ${grp.name}`}
                              onClick={() =>
                                setNewKgGroups((prev) =>
                                  prev.filter((item) => item.id !== grp.id)
                                )
                              }
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="px-3 py-2 bg-[#ECFDF5] border-t border-[#CBD5CE] flex items-center justify-between text-xs font-bold text-[#064E3B]">
                        <span>סה״כ מחיר לכל {newKgGroups.length} הקבוצות:</span>
                        <span className="tabular-nums">
                          {formatShekels(
                            newKgGroups.reduce((sum, g) => sum + (g.price || 0), 0)
                          )}
                        </span>
                      </div>
                    </>
                  )}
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

          {/* Full Brought-Animals History List with Single & Clear-All Removal */}
          {selectedKg && history && (
            <BroughtAnimalsList
              title={`חיות שכבר הובאו ל${displayScopeName}`}
              history={history}
              highlightAnimalIds={animalsBrought}
              showGroupTag={availableGroups.length > 1}
              emptyText={`עדיין לא נרשמו חיות קודמות עבור ${displayScopeName}.`}
              onRemoveAnimal={(animalId, sessionId) =>
                onRemoveAnimalFromHistory(
                  selectedKg.id,
                  animalId,
                  activeGroup?.id,
                  sessionId
                )
              }
              onClearAll={() =>
                onClearAnimalHistory(selectedKg.id, activeGroup?.id)
              }
            />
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
