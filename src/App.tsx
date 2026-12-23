import { AlertTriangle, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityModal } from './components/ActivityModal';
import { AnimalsView } from './components/AnimalsView';
import { DailyAgendaView } from './components/DailyAgendaView';
import { DailyReportModal } from './components/DailyReportModal';
import { KindergartensView } from './components/KindergartensView';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { MonthSyncModal } from './components/MonthSyncModal';
import { PWAInstallButton } from './components/PWAInstallBanner';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { TopBar } from './components/TopBar';
import { WeeklyScheduleView } from './components/WeeklyScheduleView';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { useAppStorage } from './hooks/useAppStorage';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  ActivitySession,
  Animal,
  AppTab,
  Kindergarten,
  KindergartenGroup,
  MonthSyncCandidate,
} from './types';
import { formatIsoDate, getEffectiveGroups, getYearMonth } from './utils/scheduleHelpers';

const ONBOARDING_KEY = 'geula_animals_onboarding_seen_v1';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const {
    kindergartens,
    setKindergartens,
    animals,
    setAnimals,
    sessions,
    setSessions,
    profile,
    setProfile,
    notes,
    setNotes,
    quotes,
    setQuotes,
    clearSessionsOnly,
    resetToDemoData,
    exportBackupJson,
    importBackupJson,
  } = useAppStorage();

  const isOnline = useOnlineStatus();
  const todayIso = useMemo(() => formatIsoDate(new Date()), []);
  const [activeTab, setActiveTab] = useState<AppTab>('calendar');
  const [showWelcomeGuide, setShowWelcomeGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) !== '1';
    } catch {
      return true;
    }
  });

  const [currentYearMonth, setCurrentYearMonth] = useState<string>(() =>
    getYearMonth(todayIso)
  );
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const [activityModalState, setActivityModalState] = useState<{
    open: boolean;
    date: string;
    editing: ActivitySession | null;
  }>({ open: false, date: todayIso, editing: null });

  const [reportModalDate, setReportModalDate] = useState<string | null>(null);
  const [monthSyncState, setMonthSyncState] = useState<{
    open: boolean;
    sourceMonth: string;
    targetMonth: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [hasUnsavedReminders, setHasUnsavedReminders] = useState(false);
  const [pendingDiscardAction, setPendingDiscardAction] = useState<(() => void) | null>(null);

  const handleRemindersDirtyChange = useCallback((isDirty: boolean) => {
    setHasUnsavedReminders(isDirty);
  }, []);

  const runGuarded = useCallback(
    (action: () => void) => {
      if (hasUnsavedReminders) {
        setPendingDiscardAction(() => action);
      } else {
        action();
      }
    },
    [hasUnsavedReminders]
  );

  useEffect(() => {
    if (!pendingDiscardAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDiscardAction(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDiscardAction]);

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const handleCloseWelcomeGuide = () => {
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setShowWelcomeGuide(false);
    setActiveTab('calendar');
  };

  const kindergartensMap = useMemo(() => {
    const map: Record<string, Kindergarten> = {};
    for (const k of kindergartens) map[k.id] = k;
    return map;
  }, [kindergartens]);

  const animalsMap = useMemo(() => {
    const map: Record<string, Animal> = {};
    for (const a of animals) map[a.id] = a;
    return map;
  }, [animals]);

  const handleSelectDate = (dateIso: string) => {
    setSelectedDate(dateIso);
    const ym = getYearMonth(dateIso);
    if (ym !== currentYearMonth) {
      setCurrentYearMonth(ym);
    }
  };

  const handleOpenAddActivity = (dateIso: string) => {
    setActivityModalState({ open: true, date: dateIso, editing: null });
  };

  const handleOpenEditActivity = (session: ActivitySession) => {
    setActivityModalState({ open: true, date: session.date, editing: session });
  };

  const handleSaveActivity = (
    payload: Omit<ActivitySession, 'id'>,
    repeatDates: string[],
    editingId?: string
  ) => {
    if (editingId) {
      setSessions((prev) =>
        prev.map((s) => (s.id === editingId ? { ...payload, id: editingId } : s))
      );
      showToast('הפעילות עודכנה בהצלחה');
    } else {
      const created: ActivitySession[] = repeatDates.map((dt, index) => ({
        ...payload,
        id: makeId('sess'),
        date: dt,
        animalsBrought: index === 0 ? payload.animalsBrought : [],
      }));
      setSessions((prev) => [...prev, ...created]);
      showToast(
        created.length > 1
          ? `נוספו ${created.length} פעילויות קבועות לחודש`
          : 'הפעילות נוספה ליומן'
      );
    }
    setActivityModalState((prev) => ({ ...prev, open: false, editing: null }));
  };

  const handleDeleteActivity = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setActivityModalState((prev) => ({ ...prev, open: false, editing: null }));
    showToast('הפעילות נמחקה מהיומן');
  };

  const handleToggleStatus = (session: ActivitySession) => {
    const nextStatus = session.status === 'בוצע' ? 'מתוכנן' : 'בוצע';
    setSessions((prev) =>
      prev.map((s) => (s.id === session.id ? { ...s, status: nextStatus } : s))
    );
  };

  const handleIncludeAllGroups = (session: ActivitySession) => {
    const kg = kindergartensMap[session.kindergartenId];
    if (!kg) return;
    const allGroups = getEffectiveGroups(kg);
    if (allGroups.length <= 1) return;
    const allSum = allGroups.reduce(
      (sum, g) => sum + (Number.isFinite(g.price) && g.price >= 0 ? g.price : 0),
      0
    );
    setSessions((prev) =>
      prev.map((s) =>
        s.id === session.id
          ? {
              ...s,
              groupId: undefined,
              groupName: `${kg.name} (${allGroups.length} קבוצות)`,
              groupIds: allGroups.map((g) => g.id),
              groupNames: allGroups.map((g) => g.name),
              price: allSum,
            }
          : s
      )
    );
    showToast(`עודכן לכל ${allGroups.length} הקבוצות ב${kg.name} (${allSum} ₪)`);
  };

  const handleQuickUpdateAnimals = (sessionId: string, animalIds: string[]) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId ? { ...s, animalsBrought: animalIds } : s
      )
    );
  };

  const handleCreateQuickKindergarten = (
    kg: Omit<Kindergarten, 'id'>
  ): Kindergarten => {
    const created: Kindergarten = { ...kg, id: makeId('kg') };
    setKindergartens((prev) => [...prev, created]);
    return created;
  };

  const handleAddKindergarten = (kg: Omit<Kindergarten, 'id'>) => {
    setKindergartens((prev) => [...prev, { ...kg, id: makeId('kg') }]);
    showToast(`נוסף ליומן: ${kg.name}`);
  };

  const handleUpdateKindergarten = (updated: Kindergarten) => {
    setKindergartens((prev) =>
      prev.map((k) => (k.id === updated.id ? updated : k))
    );
    showToast(`עודכנו פרטי ${updated.name}`);
  };

  const handleDeleteKindergarten = (id: string) => {
    setKindergartens((prev) => prev.filter((k) => k.id !== id));
    showToast('המקום הוסר מהרשימה');
  };

  const handleAddGroupToKindergarten = (
    kindergartenId: string,
    groupName: string,
    groupPrice: number
  ): KindergartenGroup | null => {
    const kg = kindergartens.find((k) => k.id === kindergartenId);
    if (!kg) return null;

    const cleanName = groupName.trim();
    const cleanPrice = Math.max(0, Number.isFinite(groupPrice) ? groupPrice : 0);
    if (!cleanName) return null;

    const newGroup: KindergartenGroup = {
      id: makeId('grp'),
      name: cleanName,
      price: cleanPrice,
    };

    const hadCustomGroups = Array.isArray(kg.groups) && kg.groups.length > 0;
    const defaultGroupId = !hadCustomGroups ? makeId('grp') : kg.groups![0].id;

    const nextGroups: KindergartenGroup[] = hadCustomGroups
      ? [...kg.groups!, newGroup]
      : [
          {
            id: defaultGroupId,
            name: kg.name,
            price: typeof kg.defaultPrice === 'number' ? kg.defaultPrice : 0,
          },
          newGroup,
        ];

    setKindergartens((prev) =>
      prev.map((k) =>
        k.id === kindergartenId ? { ...k, groups: nextGroups } : k
      )
    );

    if (!hadCustomGroups) {
      setSessions((prev) =>
        prev.map((s) =>
          s.kindergartenId === kindergartenId && !s.groupId
            ? { ...s, groupId: defaultGroupId, groupName: kg.name }
            : s
        )
      );
    }

    showToast(`נוספה קבוצה "${cleanName}" ל${kg.name}`);
    return newGroup;
  };

  const handleRemoveAnimalFromHistory = (
    kindergartenId: string,
    animalId: string,
    groupId?: string,
    sessionId?: string
  ) => {
    const kg = kindergartensMap[kindergartenId];
    const effectiveGroups = kg ? getEffectiveGroups(kg) : [];
    const defaultGroupId = effectiveGroups[0]?.id || 'default';

    setSessions((prev) =>
      prev.map((s) => {
        if (sessionId) {
          if (s.id !== sessionId) return s;
          return {
            ...s,
            animalsBrought: s.animalsBrought.filter((id) => id !== animalId),
          };
        }
        if (s.kindergartenId !== kindergartenId || s.status === 'בוטל') return s;
        if (groupId) {
          if (Array.isArray(s.groupIds) && s.groupIds.length > 0) {
            if (!s.groupIds.includes(groupId)) return s;
          } else if (s.groupId) {
            if (s.groupId !== groupId) return s;
          } else if (groupId !== defaultGroupId && groupId !== 'default') {
            return s;
          }
        }
        if (!s.animalsBrought.includes(animalId)) return s;
        return {
          ...s,
          animalsBrought: s.animalsBrought.filter((id) => id !== animalId),
        };
      })
    );
    showToast('החיה הוסרה מרשימת החיות שהובאו');
  };

  const handleClearAnimalHistory = (
    kindergartenId: string,
    groupId?: string
  ) => {
    const kg = kindergartensMap[kindergartenId];
    const effectiveGroups = kg ? getEffectiveGroups(kg) : [];
    const defaultGroupId = effectiveGroups[0]?.id || 'default';

    setSessions((prev) =>
      prev.map((s) => {
        if (s.kindergartenId !== kindergartenId || s.status === 'בוטל') return s;
        if (groupId) {
          if (Array.isArray(s.groupIds) && s.groupIds.length > 0) {
            if (!s.groupIds.includes(groupId)) return s;
          } else if (s.groupId) {
            if (s.groupId !== groupId) return s;
          } else if (groupId !== defaultGroupId && groupId !== 'default') {
            return s;
          }
        }
        if (s.animalsBrought.length === 0) return s;
        return { ...s, animalsBrought: [] };
      })
    );
    showToast('רשימת החיות שהובאו נוקתה — אפשר להתחיל מחדש');
  };

  const handleAddAnimal = (ani: Omit<Animal, 'id'>) => {
    setAnimals((prev) => [...prev, { ...ani, id: makeId('ani') }]);
    showToast(`החיה "${ani.name}" נוספה לרשימה`);
  };

  const handleToggleAnimalActive = (id: string) => {
    setAnimals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
  };

  const handleDeleteAnimal = (id: string) => {
    setAnimals((prev) => prev.filter((a) => a.id !== id));
  };

  const handleConfirmMonthSync = (
    candidates: MonthSyncCandidate[],
    sourceMonth: string,
    targetMonth: string,
    replaceExistingTarget: boolean
  ) => {
    const newSessions: ActivitySession[] = candidates.map((c) => ({
      id: makeId('sess'),
      date: c.targetDate,
      startTime: c.startTime,
      endTime: c.endTime,
      kindergartenId: c.kindergartenId,
      groupId: c.groupId,
      groupName: c.groupName,
      groupIds: c.groupIds,
      groupNames: c.groupNames,
      animalsBrought: [],
      status: 'מתוכנן',
      price: c.price,
      notes: c.notes,
      syncedFromMonth: sourceMonth,
    }));

    setSessions((prev) => {
      const base = replaceExistingTarget
        ? prev.filter((s) => getYearMonth(s.date) !== targetMonth)
        : prev;
      return [...base, ...newSessions];
    });

    setCurrentYearMonth(targetMonth);
    setSelectedDate(`${targetMonth}-01`);
    setMonthSyncState(null);
    showToast(`סונכרנו ${newSessions.length} פעילויות לחודש החדש`);
  };

  const handleSaveNote = (text: string, editingId?: string) => {
    const nowIso = new Date().toISOString();
    if (editingId) {
      setNotes((prev) =>
        prev.map((n) => (n.id === editingId ? { ...n, text, updatedAt: nowIso } : n))
      );
      showToast('ההודעה עודכנה בהצלחה');
    } else {
      setNotes((prev) => [
        { id: makeId('note'), text, createdAt: nowIso, updatedAt: nowIso },
        ...prev,
      ]);
      showToast('ההודעה נשמרה בתזכורות');
    }
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    showToast('ההודעה נמחקה');
  };

  const handleSaveQuote = (
    payload: { clientName: string; requestDetails: string; quotedPrice: number },
    editingId?: string
  ) => {
    const nowIso = new Date().toISOString();
    if (editingId) {
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === editingId ? { ...q, ...payload, updatedAt: nowIso } : q
        )
      );
      showToast('הצעת המחיר עודכנה בהצלחה');
    } else {
      setQuotes((prev) => [
        { id: makeId('quote'), ...payload, createdAt: nowIso, updatedAt: nowIso },
        ...prev,
      ]);
      showToast('הצעת המחיר נשמרה');
    }
  };

  const handleDeleteQuote = (id: string) => {
    setQuotes((prev) => prev.filter((q) => q.id !== id));
    showToast('הצעת המחיר נמחקה');
  };

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#111C16] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === activeTab) return;
          runGuarded(() => setActiveTab(tab));
        }}
        onOpenGuide={() => runGuarded(() => setShowWelcomeGuide(true))}
        onOpenDailyReport={() =>
          runGuarded(() => setReportModalDate(selectedDate || todayIso))
        }
        businessName={profile.businessName}
      />

      <main className="no-print flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 py-5 pb-20 md:pb-10 space-y-5">
        <PWAInstallButton />

        {activeTab === 'calendar' && (
          <MonthlyCalendarView
            currentYearMonth={currentYearMonth}
            selectedDate={selectedDate}
            todayIso={todayIso}
            sessions={sessions}
            kindergartensMap={kindergartensMap}
            animalsMap={animalsMap}
            profile={profile}
            onChangeMonth={setCurrentYearMonth}
            onSelectDate={handleSelectDate}
            onAddActivity={handleOpenAddActivity}
            onEditActivity={handleOpenEditActivity}
            onToggleStatus={handleToggleStatus}
            onIncludeAllGroups={handleIncludeAllGroups}
            onOpenMonthSync={(sourceMonth, targetMonth) =>
              setMonthSyncState({ open: true, sourceMonth, targetMonth })
            }
            onOpenDailyReport={(dateIso) => setReportModalDate(dateIso)}
            onOpenWeeklyView={() => setActiveTab('weekly')}
          />
        )}

        {activeTab === 'weekly' && (
          <WeeklyScheduleView
            selectedDate={selectedDate}
            todayIso={todayIso}
            sessions={sessions}
            kindergartensMap={kindergartensMap}
            animalsMap={animalsMap}
            onSelectDate={handleSelectDate}
            onAddActivity={handleOpenAddActivity}
            onEditActivity={handleOpenEditActivity}
            onToggleStatus={handleToggleStatus}
            onIncludeAllGroups={handleIncludeAllGroups}
            onOpenDailyView={(dateIso) => {
              handleSelectDate(dateIso);
              setActiveTab('daily');
            }}
            onOpenDailyReport={(dateIso) => setReportModalDate(dateIso)}
          />
        )}

        {activeTab === 'daily' && (
          <DailyAgendaView
            selectedDate={selectedDate}
            todayIso={todayIso}
            sessions={sessions}
            kindergartensMap={kindergartensMap}
            animals={animals}
            animalsMap={animalsMap}
            onSelectDate={handleSelectDate}
            onAddActivity={handleOpenAddActivity}
            onEditActivity={handleOpenEditActivity}
            onQuickUpdateAnimals={handleQuickUpdateAnimals}
            onRemoveAnimalFromHistory={handleRemoveAnimalFromHistory}
            onClearAnimalHistory={handleClearAnimalHistory}
            onToggleStatus={handleToggleStatus}
            onIncludeAllGroups={handleIncludeAllGroups}
            onOpenDailyReport={(dateIso) => setReportModalDate(dateIso)}
          />
        )}

        {activeTab === 'kindergartens' && (
          <KindergartensView
            kindergartens={kindergartens}
            sessions={sessions}
            animalsMap={animalsMap}
            onAddKindergarten={handleAddKindergarten}
            onUpdateKindergarten={handleUpdateKindergarten}
            onDeleteKindergarten={handleDeleteKindergarten}
            onAddGroupToKindergarten={handleAddGroupToKindergarten}
            onRemoveAnimalFromHistory={handleRemoveAnimalFromHistory}
            onClearAnimalHistory={handleClearAnimalHistory}
          />
        )}

        {activeTab === 'animals' && (
          <AnimalsView
            animals={animals}
            sessions={sessions}
            profile={profile}
            notes={notes}
            quotes={quotes}
            onAddAnimal={handleAddAnimal}
            onToggleAnimalActive={handleToggleAnimalActive}
            onDeleteAnimal={handleDeleteAnimal}
            onUpdateProfile={setProfile}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
            onSaveQuote={handleSaveQuote}
            onDeleteQuote={handleDeleteQuote}
            onRemindersDirtyChange={handleRemindersDirtyChange}
            onGuardAction={runGuarded}
            onExportBackup={exportBackupJson}
            onImportBackup={importBackupJson}
            onClearSessions={() => {
              clearSessionsOnly();
              showToast('היומן נוקה');
            }}
            onResetDemo={() => {
              resetToDemoData();
              showToast('שוחזרו נתוני הדוגמה');
            }}
            onOpenGuide={() => setShowWelcomeGuide(true)}
          />
        )}
      </main>

      {/* Full-Screen Blocking Entry Guide & Demo Video Overlay */}
      {showWelcomeGuide && (
        <WelcomeOnboardingModal onClose={handleCloseWelcomeGuide} />
      )}

      {activityModalState.open && (
        <ActivityModal
          initialDate={activityModalState.date}
          editingSession={activityModalState.editing}
          kindergartens={kindergartens}
          animals={animals}
          allSessions={sessions}
          onClose={() =>
            setActivityModalState((prev) => ({
              ...prev,
              open: false,
              editing: null,
            }))
          }
          onSave={handleSaveActivity}
          onDelete={handleDeleteActivity}
          onCreateQuickKindergarten={handleCreateQuickKindergarten}
          onUpdateKindergarten={handleUpdateKindergarten}
          onAddGroupToKindergarten={handleAddGroupToKindergarten}
          onRemoveAnimalFromHistory={handleRemoveAnimalFromHistory}
          onClearAnimalHistory={handleClearAnimalHistory}
        />
      )}

      {monthSyncState?.open && (
        <MonthSyncModal
          initialSourceMonth={monthSyncState.sourceMonth}
          initialTargetMonth={monthSyncState.targetMonth}
          sessions={sessions}
          kindergartensMap={kindergartensMap}
          animalsMap={animalsMap}
          onClose={() => setMonthSyncState(null)}
          onConfirmSync={handleConfirmMonthSync}
        />
      )}

      {reportModalDate && (
        <DailyReportModal
          initialDate={reportModalDate}
          sessions={sessions}
          kindergartensMap={kindergartensMap}
          animalsMap={animalsMap}
          profile={profile}
          onClose={() => setReportModalDate(null)}
        />
      )}

      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-16 md:bottom-6 right-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#B45309] px-3.5 py-2 text-xs font-bold text-white shadow-lg"
        >
          <WifiOff className="w-4 h-4" aria-hidden="true" />
          <span>מצב לא מקוון — הנתונים נשמרים במכשיר</span>
        </div>
      )}

      <ScrollToTopButton onVisibilityChange={setShowScrollTop} />

      {toast && (
        <div
          role="status"
          className={`no-print fixed left-1/2 -translate-x-1/2 z-50 bg-[#064E3B] text-white text-xs md:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap ${
            showScrollTop ? 'bottom-32 md:bottom-22' : 'bottom-16 md:bottom-6'
          }`}
        >
          {toast}
        </div>
      )}

      {pendingDiscardAction && (
        <div
          className="fixed inset-0 z-[70] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-reminders-title"
        >
          <div className="bg-white w-full max-w-md rounded-2xl border border-[#CBD5CE] shadow-2xl p-5 md:p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/50 flex items-center justify-center shrink-0 text-[#B45309]">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2
                  id="unsaved-reminders-title"
                  className="font-display text-lg font-bold text-[#111C16]"
                >
                  יש שינויים שלא נשמרו
                </h2>
                <p className="text-sm text-[#3F4D44]">
                  הזנת פרטים בתזכורות שעדיין לא נשמרו. האם לחזור ולשמור או להמשיך ללא שמירה?
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingDiscardAction(null)}
                className="px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                חזור לשמור
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingDiscardAction;
                  setPendingDiscardAction(null);
                  setHasUnsavedReminders(false);
                  action();
                }}
                className="px-4 py-2.5 min-h-[44px] bg-white hover:bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] text-sm font-bold rounded-xl transition-colors cursor-pointer"
              >
                המשך ללא שמירה
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
