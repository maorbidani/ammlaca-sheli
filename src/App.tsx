import { WifiOff } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ActivityModal } from './components/ActivityModal';
import { AnimalsView } from './components/AnimalsView';
import { DailyAgendaView } from './components/DailyAgendaView';
import { DailyReportModal } from './components/DailyReportModal';
import { KindergartensView } from './components/KindergartensView';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { MonthSyncModal } from './components/MonthSyncModal';
import { PWAInstallButton } from './components/PWAInstallBanner';
import { TopBar } from './components/TopBar';
import { WeeklyScheduleView } from './components/WeeklyScheduleView';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { useAppStorage } from './hooks/useAppStorage';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { ActivitySession, Animal, AppTab, Kindergarten, MonthSyncCandidate } from './types';
import { formatIsoDate, getYearMonth } from './utils/scheduleHelpers';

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

  return (
    <div className="min-h-screen bg-[#F4F7F2] text-[#111C16] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenGuide={() => setShowWelcomeGuide(true)}
        onOpenDailyReport={() => setReportModalDate(selectedDate || todayIso)}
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
            onToggleStatus={handleToggleStatus}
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
          />
        )}

        {activeTab === 'animals' && (
          <AnimalsView
            animals={animals}
            sessions={sessions}
            profile={profile}
            onAddAnimal={handleAddAnimal}
            onToggleAnimalActive={handleToggleAnimalActive}
            onDeleteAnimal={handleDeleteAnimal}
            onUpdateProfile={setProfile}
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

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#064E3B] text-white text-xs md:text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
