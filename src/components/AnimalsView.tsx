import {
  Bell,
  Download,
  PawPrint,
  Phone,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import {
  ActivitySession,
  Animal,
  BusinessProfile,
  GeneralNote,
  PriceQuote,
} from '../types';
import { PWAInstallButton } from './PWAInstallBanner';
import { RemindersPanel } from './RemindersPanel';

interface AnimalsViewProps {
  animals: Animal[];
  sessions: ActivitySession[];
  profile: BusinessProfile;
  notes: GeneralNote[];
  quotes: PriceQuote[];
  onAddAnimal: (animal: Omit<Animal, 'id'>) => void;
  onToggleAnimalActive: (id: string) => void;
  onDeleteAnimal: (id: string) => void;
  onUpdateProfile: (profile: BusinessProfile) => void;
  onSaveNote: (text: string, editingId?: string) => void;
  onDeleteNote: (id: string) => void;
  onSaveQuote: (
    payload: { clientName: string; requestDetails: string; quotedPrice: number },
    editingId?: string
  ) => void;
  onDeleteQuote: (id: string) => void;
  onRemindersDirtyChange: (isDirty: boolean) => void;
  onGuardAction: (action: () => void) => void;
  onExportBackup: () => string;
  onImportBackup: (json: string) => { ok: boolean; error?: string };
  onClearSessions: () => void;
  onResetDemo: () => void;
  onOpenGuide: () => void;
}

const CATEGORIES = ['יונקים', 'ציפורים', 'זוחלים', 'פרוקי רגליים', 'אחר'];

export function AnimalsView({
  animals,
  sessions,
  profile,
  notes,
  quotes,
  onAddAnimal,
  onToggleAnimalActive,
  onDeleteAnimal,
  onUpdateProfile,
  onSaveNote,
  onDeleteNote,
  onSaveQuote,
  onDeleteQuote,
  onRemindersDirtyChange,
  onGuardAction,
  onExportBackup,
  onImportBackup,
  onClearSessions,
  onResetDemo,
  onOpenGuide,
}: AnimalsViewProps) {
  const [subTab, setSubTab] = useState<'animals' | 'reminders'>('animals');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('יונקים');
  const [careNote, setCareNote] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [animalError, setAnimalError] = useState('');
  const [confirmReset, setConfirmReset] = useState<'clear' | 'demo' | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const usageCounts: Record<string, number> = {};
  for (const s of sessions) {
    if (s.status === 'בוטל') continue;
    for (const aniId of s.animalsBrought) {
      usageCounts[aniId] = (usageCounts[aniId] || 0) + 1;
    }
  }

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setAnimalError('יש להזין שם חיה.');
      return;
    }
    const exists = animals.some(
      (a) => a.name.trim().toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setAnimalError(`החיה "${cleaned}" כבר קיימת ברשימה.`);
      return;
    }
    onAddAnimal({
      name: cleaned,
      category,
      careNote: careNote.trim() || undefined,
      active: true,
    });
    setName('');
    setCareNote('');
    setAnimalError('');
  };

  const handleDownloadBackup = () => {
    const json = onExportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `geula-animals-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('קובץ הגיבוי הורד בהצלחה.');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportBackup(String(reader.result || ''));
      setBackupMessage(
        result.ok
          ? 'הנתונים שוחזרו מהגיבוי בהצלחה.'
          : result.error || 'שגיאה בשחזור הקובץ.'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111C16]">
            החיות של ממלכת החיות והגדרות עסק
          </h1>
          <p className="text-sm text-[#3F4D44] mt-1">
            רשימת החיות שלך לפעילויות, התקנת האפליקציה לדף הבית וגיבוי אישי.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onGuardAction(onOpenGuide)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-white border border-[#CBD5CE] hover:border-[#0F764A] text-[#0F764A] text-sm font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            מדריך וסרטון הדגמה
          </button>
          <PWAInstallButton compact />
        </div>
      </div>

      {/* Top sub-tab bar inside Animals: "החיות שלי" vs "תזכורות" */}
      <div
        role="tablist"
        aria-label="חלוקת לשונית החיות שלי"
        className="inline-flex flex-wrap items-center gap-2 p-1.5 bg-white border border-[#CBD5CE] rounded-2xl shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'animals'}
          onClick={() => {
            if (subTab === 'animals') return;
            onGuardAction(() => setSubTab('animals'));
          }}
          className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'animals'
              ? 'bg-[#0F764A] text-white shadow-xs'
              : 'text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2]'
          }`}
        >
          <PawPrint className="w-4 h-4" aria-hidden="true" />
          <span>החיות שלי</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'reminders'}
          onClick={() => setSubTab('reminders')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'reminders'
              ? 'bg-[#0F764A] text-white shadow-xs'
              : 'text-[#3F4D44] hover:text-[#111C16] hover:bg-[#F4F7F2]'
          }`}
        >
          <Bell className="w-4 h-4" aria-hidden="true" />
          <span>תזכורות</span>
          {notes.length + quotes.length > 0 && (
            <span
              className={`tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-md ${
                subTab === 'reminders'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#ECFDF5] text-[#065F46]'
              }`}
            >
              {notes.length + quotes.length}
            </span>
          )}
        </button>
      </div>

      {subTab === 'reminders' ? (
        <RemindersPanel
          notes={notes}
          quotes={quotes}
          onSaveNote={onSaveNote}
          onDeleteNote={onDeleteNote}
          onSaveQuote={onSaveQuote}
          onDeleteQuote={onDeleteQuote}
          onDirtyChange={onRemindersDirtyChange}
          onGuardAction={onGuardAction}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={handleAdd}
            className="bg-white border border-[#CBD5CE] rounded-2xl p-4 md:p-5 space-y-3 shadow-xs"
          >
            <h2 className="font-display text-base font-bold text-[#111C16]">
              הוספת חיה חדשה לרשימה
            </h2>
            {animalError && (
              <div className="p-2.5 rounded-lg bg-[#FEE2E2] border border-[#DC2626]/30 text-xs font-semibold text-[#991B1B]">
                {animalError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="שם החיה (למשל: אוגר)"
                className="min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A]"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-xl text-sm bg-white focus:outline-none focus:border-[#0F764A]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={careNote}
                onChange={(e) => setCareNote(e.target.value)}
                placeholder="הערת הפעלה (לא חובה)"
                className="min-h-[44px] px-3 py-2 border border-[#CBD5CE] rounded-xl text-sm focus:outline-none focus:border-[#0F764A]"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>הוסף חיה</span>
            </button>
          </form>

          <div className="bg-white border border-[#CBD5CE] rounded-2xl overflow-hidden divide-y divide-[#E2E8E3] shadow-xs">
            {animals.map((animal) => (
              <div
                key={animal.id}
                className={`p-4 flex items-center justify-between gap-4 ${
                  !animal.active ? 'opacity-60 bg-[#FAFBF9]' : ''
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs text-[#3F4D44]">
                    <span className="font-semibold text-[#0F764A]">{animal.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      הובאה {usageCounts[animal.id] || 0} פעמים
                    </span>
                  </div>
                  <div className="font-display text-base font-bold text-[#111C16]">
                    {animal.name}
                  </div>
                  {animal.careNote && (
                    <p className="text-xs text-[#3F4D44]">{animal.careNote}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAnimalActive(animal.id)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                      animal.active
                        ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                        : 'bg-white border-[#CBD5CE] text-[#3F4D44]'
                    }`}
                  >
                    {animal.active ? 'פעילה' : 'מושהית'}
                  </button>
                  <button
                    type="button"
                    aria-label={`מחק את ${animal.name}`}
                    onClick={() => onDeleteAnimal(animal.id)}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#CBD5CE] text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Business Card + App Icon + Backup Controls */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#CBD5CE] rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 bg-[#ECFDF5] border-b border-[#A7F3D0] flex items-center gap-3.5">
              <img
                src="/pwa-192x192.png"
                alt="סמל האפליקציה הממלכה שלי"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl border border-[#0F764A]/25 bg-white shadow-sm shrink-0 object-contain"
              />
              <div>
                <div className="font-display text-base font-bold text-[#064E3B]">
                  אייקון האפליקציה: &quot;הממלכה שלי&quot;
                </div>
                <p className="text-xs text-[#047857]">
                  הלוגו הרשמי של ממלכת החיות של גאולה
                </p>
              </div>
            </div>

            {!imgFailed ? (
              <div className="w-full bg-white overflow-hidden border-b border-[#CBD5CE] flex items-center justify-center py-4 px-2">
                <img
                  src="/assets/aistudio/Screenshot_20261220_185619_WhatsAppBusiness_d22e7f21.jpg"
                  alt="לוגו ממלכת החיות של גאולה"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full max-w-[340px] max-h-[260px] object-contain scale-[1.12]"
                />
              </div>
            ) : (
              <div className="p-6 bg-[#ECFDF5] border-b border-[#CBD5CE] flex items-center gap-3">
                <PawPrint className="w-7 h-7 text-[#0F764A]" aria-hidden="true" />
                <div>
                  <div className="font-display font-bold text-[#111C16]">
                    {profile.businessName}
                  </div>
                  <div className="text-xs text-[#3F4D44] tabular-nums">
                    {profile.phone}
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 md:p-5 space-y-3">
              <h2 className="font-display text-base font-bold text-[#111C16]">
                פרטי העסק לדו״ח היומי
              </h2>
              <div className="space-y-2.5">
                <div>
                  <label
                    htmlFor="business-name-input"
                    className="block text-xs font-semibold text-[#3F4D44] mb-1"
                  >
                    שם העסק
                  </label>
                  <input
                    id="business-name-input"
                    type="text"
                    value={profile.businessName}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, businessName: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 py-1.5 border border-[#CBD5CE] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="business-phone-input"
                    className="block text-xs font-semibold text-[#3F4D44] mb-1"
                  >
                    טלפון העסק
                  </label>
                  <div className="relative">
                    <Phone
                      className="w-4 h-4 text-[#0F764A] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="business-phone-input"
                      type="tel"
                      dir="ltr"
                      value={profile.phone}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, phone: e.target.value })
                      }
                      className="w-full min-h-[42px] pr-9 pl-3 py-1.5 border border-[#CBD5CE] rounded-xl text-sm text-right tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Data Backup & Reset */}
          <div className="bg-white border border-[#CBD5CE] rounded-2xl p-4 md:p-5 space-y-3 shadow-xs">
            <h2 className="font-display text-base font-bold text-[#111C16]">
              גיבוי ושחזור נתונים
            </h2>
            <p className="text-xs text-[#3F4D44]">
              כל הנתונים נשמרים אוטומטית בדפדפן. מומלץ לשמור מדי פעם קובץ גיבוי למחשב או לטלפון.
            </p>

            {backupMessage && (
              <div className="p-2.5 rounded-xl bg-[#ECFDF5] border border-[#6EE7B7] text-xs font-semibold text-[#065F46]">
                {backupMessage}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-bold bg-[#F4F7F2] hover:bg-[#ECFDF5] border border-[#CBD5CE] rounded-xl text-[#111C16] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                <span>הורד קובץ גיבוי</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-bold bg-[#F4F7F2] hover:bg-[#ECFDF5] border border-[#CBD5CE] rounded-xl text-[#111C16] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                <span>טען מקובץ גיבוי</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                aria-label="בחר קובץ גיבוי JSON"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="pt-3 border-t border-[#E2E8E3] space-y-2">
              {confirmReset === null ? (
                <div className="flex flex-wrap gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setConfirmReset('clear')}
                    className="text-[#B91C1C] font-semibold hover:underline cursor-pointer py-1"
                  >
                    נקה את כל הפעילויות ביומן (התחל דף חלק)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset('demo')}
                    className="inline-flex items-center gap-1 text-[#3F4D44] hover:text-[#111C16] cursor-pointer py-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>שחזר נתוני דוגמה</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] space-y-2 text-xs">
                  <p className="font-bold text-[#991B1B]">
                    {confirmReset === 'clear'
                      ? 'האם למחוק את כל הפעילויות מהיומן? (רשימת הגנים והחיות תישמר)'
                      : 'האם לשחזר את נתוני הדוגמה הראשוניים?'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmReset === 'clear') onClearSessions();
                        else onResetDemo();
                        setConfirmReset(null);
                      }}
                      className="px-3 py-1.5 bg-[#B91C1C] text-white font-bold rounded-lg cursor-pointer"
                    >
                      אישור
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(null)}
                      className="px-3 py-1.5 bg-white border border-[#CBD5CE] rounded-lg text-[#111C16] cursor-pointer"
                    >
                      ביטול
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
      )}
    </div>
  );
}
