import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileText,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DemoVideoPlayer } from './DemoVideoPlayer';
import { PWAInstallButton } from './PWAInstallBanner';

interface WelcomeOnboardingModalProps {
  onClose: () => void;
}

interface GuideStep {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  icon: typeof Building2;
  accentBg: string;
  accentBorder: string;
  accentText: string;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-1',
    stepNumber: 1,
    title: 'הכרת האפליקציה והכנסת גנים ולקוחות',
    subtitle: 'בונים פעם אחת את מאגר הגנים, המעונות, המשפחתונים וימי ההולדת',
    description:
      'בלשונית "גנים ולקוחות" שומרים כל גן או לקוחה עם שם המקום, סוג המסגרת (גן ילדים, מעון, משפחתון, יום הולדת או קייטנה), שם הגננת ומספר הטלפון. כך בכל שיבוץ ביומן ובכל דו"ח יומי בסוף היום הפרטים יופיעו אוטומטית בלי לרשום מחדש.',
    highlights: [
      'שמירת טלפון ואיש קשר עם חיוג מהיר ושליחת וואטסאפ בלחיצה.',
      'צביעה ברורה לפי סוג המסגרת כדי לזהות מיד בין גן ילדים, מעון, משפחתון ויום הולדת.',
      'אפשרות להוסיף גן חדש גם תוך כדי קביעת פעילות ביומן.',
    ],
    icon: Building2,
    accentBg: 'bg-[#ECFDF5]',
    accentBorder: 'border-[#6EE7B7]',
    accentText: 'text-[#065F46]',
  },
  {
    id: 'step-2',
    stepNumber: 2,
    title: 'קביעת לו"ז חודשי, שבועי ויומי עד הדקה',
    subtitle: 'כמה גנים באותו יום, בשעות מדויקות ועם חזרה שבועית קבועה',
    description:
      'בלוח החודשי או בתצוגה השבועית בוחרים כל תאריך וקובעים שעת התחלה ושעת סיום מדויקות עד הדקה (לדוגמה 09:15–10:00 לגן ראשון ו-10:30–11:15 למעון שני באותו יום). אם הגן קבוע אצלך בכל יום ראשון, פשוט מסמנים "שבץ קבוע לכל ימי א׳ בחודש" והיומן מתמלא לבד.',
    highlights: [
      'מעבר נוח בין תצוגה חודשית, תצוגה שבועית מלאה וסדר יום מפורט.',
      'קיצורי זמן מהירים (30, 45, 60, 90 דקות) לחישוב שעת הסיום.',
      'סדר כרונולוגי אוטומטי כשיש כמה גנים ברצף באותו היום.',
    ],
    icon: CalendarDays,
    accentBg: 'bg-[#EFF6FF]',
    accentBorder: 'border-[#93C5FD]',
    accentText: 'text-[#1E40AF]',
  },
  {
    id: 'step-3',
    stepNumber: 3,
    title: 'תיעוד החיה ומניעת חזרות ("לא פעמיים ארנבת")',
    subtitle: 'המערכת זוכרת איזו חיה הבאת לכל גן ומתריעה בביקור הבא',
    description:
      'ביום הפעילות או בסיומו בוחרים בלחיצה מהירה איזו חיה הבאת לגן (ארנבת, שרקן, צב יבשה, תוכי, ברווזון, לטאה ועוד) ומסמנים "בוצע". בפעם הבאה שתיכנסי לאותו הגן — בשבוע הבא או בחודש הבא — יופיע לך מיד שלט תזכורת: "בביקור הקודם הבאת ארנבת", כדי שלא תחזרי על אותה חיה בטעות.',
    highlights: [
      'תזכורת אוטומטית בכל כרטיס פעילות ובחלון העריכה של הגן.',
      'סימון אזהרה בולט אם לוחצים בטעות על חיה שהובאה בביקור האחרון.',
      'כרטיסיית היסטוריה מלאה לכל גן עם כל התאריכים והחיות שהיו בו.',
    ],
    icon: AlertTriangle,
    accentBg: 'bg-[#FFFBEB]',
    accentBorder: 'border-[#FCD34D]',
    accentText: 'text-[#92400E]',
  },
  {
    id: 'step-4',
    stepNumber: 4,
    title: 'סנכרון חודש הבא בלחיצת כפתור',
    subtitle: 'נגמר החודש? כל הימים והשעות עוברים אוטומטית לחודש החדש',
    description:
      'כשהחודש מתקרב לסיומו או כשפותחים חודש חדש וריק, האפליקציה שואלת אותך אם החודש הבא דומה לחודש הקודם. באישור שלך, כל הגנים הקבועים משובצים לימים ולשעות המדויקות של החודש החדש — ובכל גן כבר מופיעה מראש החיה האחרונה שעבדת איתה בחודש הקודם.',
    highlights: [
      'התאמה חכמה של ימי השבוע והשעות המדויקות מחודש לחודש.',
      'אפשרות לבחור אם לכלול גם ימי הולדת חד-פעמיים או רק מסגרות קבועות.',
      'תצוגה מקדימה ברורה של כל הימים והחיות הקודמות לפני האישור.',
    ],
    icon: RefreshCw,
    accentBg: 'bg-[#F0FDFA]',
    accentBorder: 'border-[#5EEAD4]',
    accentText: 'text-[#115E59]',
  },
  {
    id: 'step-5',
    stepNumber: 5,
    title: 'דו"ח יומי בערב והתקנה ישירה לדף הבית',
    subtitle: 'סיכום מסודר של כל היום כולל שעות, חיות וטלפונים',
    description:
      'בסוף כל יום לוחצים על כפתור הזהב "דו״ח יומי" למעלה ומקבלים טבלה מסודרת עם כל המקומות שהיית בהם היום, השעות המדויקות, איזו חיה הבאת ומספר הטלפון של כל גן. אפשר להעתיק לוואטסאפ, לשתף בהודעה או להדפיס בלחיצה — וגם להתקין את "הממלכה שלי" ישר לדף הבית בטלפון.',
    highlights: [
      'דו"ח יומי מוכן להעתקה, שליחה בוואטסאפ או שמירה כ-PDF.',
      'אפשרות לגיבוי ושחזור של כל הנתונים מקובץ בכל רגע.',
      'התקנה כאפליקציה עצמאית לדף הבית עם הלוגו "הממלכה שלי".',
    ],
    icon: FileText,
    accentBg: 'bg-[#FFF1F2]',
    accentBorder: 'border-[#FDA4AF]',
    accentText: 'text-[#9F1239]',
  },
];

export function WelcomeOnboardingModal({ onClose }: WelcomeOnboardingModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [activeMode, setActiveMode] = useState<'guide' | 'video'>('guide');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const currentStep = GUIDE_STEPS[stepIdx];
  const StepIcon = currentStep.icon;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === GUIDE_STEPS.length - 1;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-[#071B12]/80 backdrop-blur-sm overflow-y-auto flex flex-col items-center justify-start md:justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-guide-modal-title"
    >
      <div className="w-full max-w-4xl my-auto space-y-4">
        {/* Main Blocking Guide Window */}
        <div className="bg-white border-2 border-[#0F764A] rounded-2xl shadow-2xl overflow-hidden">
          {/* Top Modal Bar: Title + Mode Switcher + Skip + X */}
          <div className="px-4 sm:px-6 py-4 bg-[#0F764A] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/pwa-192x192.png"
                alt="לוגו הממלכה שלי"
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-xl border border-white/30 bg-white shadow-xs shrink-0 object-contain"
              />
              <div className="min-w-0">
                <h1
                  id="welcome-guide-modal-title"
                  className="font-display text-base sm:text-xl font-bold truncate"
                >
                  מדריך הפתיחה — ממלכת החיות של גאולה
                </h1>
                <p className="text-xs text-[#A7F3D0]">
                  הסבר מלא של תהליכי האפליקציה וסרטון הדגמה לפני שמתחילים
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                דלג
              </button>
              <button
                type="button"
                aria-label="סגור חלון הדרכה"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mode Switcher Bar: Explanation Steps vs Demo Video + Install */}
          <div className="px-4 sm:px-6 py-3 bg-[#F4F7F2] border-b border-[#CBD5CE] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveMode('guide')}
                className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
                  activeMode === 'guide'
                    ? 'bg-[#0F764A] border-[#0F764A] text-white shadow-xs'
                    : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
                }`}
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>הסבר מפורט ({GUIDE_STEPS.length} חלונות)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveMode('video')}
                className={`inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer border ${
                  activeMode === 'video'
                    ? 'bg-[#FDE047] border-[#EAB308] text-[#064E3B] shadow-xs'
                    : 'bg-white border-[#CBD5CE] text-[#111C16] hover:border-[#0F764A]'
                }`}
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>הפעל סרטון הדגמה</span>
              </button>
            </div>

            <PWAInstallButton compact />
          </div>

          {/* Body: Either Explanation Stepped Panel OR Demo Video Player */}
          {activeMode === 'guide' ? (
            <div>
              {/* Step Indicator Pills */}
              <div className="px-4 sm:px-6 pt-4 flex items-center justify-between gap-3">
                <div className="grid grid-cols-5 gap-1.5 flex-1">
                  {GUIDE_STEPS.map((s, idx) => {
                    const active = idx === stepIdx;
                    const passed = idx < stepIdx;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setStepIdx(idx)}
                        className={`py-2 px-2 min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#0F764A] border-[#0F764A] text-white'
                            : passed
                            ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                            : 'bg-white border-[#CBD5CE] text-[#3F4D44] hover:border-[#0F764A]/50'
                        }`}
                      >
                        <span className="hidden sm:inline">שלב {s.stepNumber}</span>
                        <span className="sm:hidden tabular-nums">{s.stepNumber}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="tabular-nums text-xs font-bold text-[#0F764A] whitespace-nowrap">
                  חלון {stepIdx + 1} מתוך {GUIDE_STEPS.length}
                </span>
              </div>

              {/* Active Step Content */}
              <div className="p-4 sm:p-6 space-y-4">
                <div
                  className={`p-4 rounded-2xl border-2 ${currentStep.accentBg} ${currentStep.accentBorder} flex items-start gap-3.5`}
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-black/10 flex items-center justify-center shrink-0">
                    <StepIcon
                      className={`w-6 h-6 ${currentStep.accentText}`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className={`text-xs font-bold ${currentStep.accentText}`}>
                      תהליך {currentStep.stepNumber} מתוך {GUIDE_STEPS.length}
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-bold text-[#111C16]">
                      {currentStep.title}
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-[#3F4D44]">
                      {currentStep.subtitle}
                    </p>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#111C16] leading-relaxed">
                  {currentStep.description}
                </p>

                <ul className="space-y-2">
                  {currentStep.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#3F4D44]"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#0F764A] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Next / Previous Navigation inside Explanation Box */}
              <div className="px-4 sm:px-6 py-3.5 bg-[#F4F7F2] border-t border-[#CBD5CE] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isFirst}
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-white border border-[#CBD5CE] hover:bg-[#ECFDF5] disabled:opacity-45 text-[#111C16] text-sm font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    <span>דף קודם</span>
                  </button>

                  {!isLast ? (
                    <button
                      type="button"
                      onClick={() =>
                        setStepIdx((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))
                      }
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                    >
                      <span>דף הבא</span>
                      <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveMode('video')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#FDE047] hover:bg-[#FACC15] text-[#064E3B] text-sm font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                    >
                      <Play className="w-4 h-4" aria-hidden="true" />
                      <span>עבור לסרטון ההדגמה</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveMode('video')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-[#0F764A] hover:underline cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>צפי בסרטון הפעולות</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 sm:p-5 bg-[#071B12]">
              <DemoVideoPlayer />
            </div>
          )}
        </div>

        {/* Dedicated "Monthly Calendar" Action Bar OUTSIDE / BELOW the explanation panel */}
        <div className="bg-white/95 border-2 border-[#FDE047] rounded-2xl p-3.5 sm:p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-semibold text-[#111C16] text-center sm:text-right">
            מוכנה להתחיל לעבוד? עברי אל לוח העבודה הראשי של ממלכת החיות.
          </p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-center">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] bg-[#FDE047] hover:bg-[#FACC15] text-[#064E3B] text-sm sm:text-base font-bold rounded-xl shadow-sm transition-colors whitespace-nowrap cursor-pointer"
            >
              <CalendarDays className="w-5 h-5" aria-hidden="true" />
              <span>כניסה ללוח החודשי</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
