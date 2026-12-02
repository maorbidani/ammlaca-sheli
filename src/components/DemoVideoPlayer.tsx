import {
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  MousePointer2,
  Pause,
  PawPrint,
  Phone,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface SceneSpec {
  id: string;
  title: string;
  subtitle: string;
  narration: string;
  durationMs: number;
}

const SCENES: SceneSpec[] = [
  {
    id: 'add-kg',
    title: '1. הכנסת גן חדש',
    subtitle: 'שלב 1 בתסריט: רישום גן וטלפון',
    narration: 'לוחצים על "הוסף גן / לקוח", מזינים את שם הגן (גן סמדר), סוג המסגרת ומספר הטלפון לשמירה קבועה.',
    durationMs: 4200,
  },
  {
    id: 'schedule-time',
    title: '2. קביעת תאריך ושעה',
    subtitle: 'שלב 2 בתסריט: שיבוץ יום ושעות עד הדקה',
    narration: 'בוחרים תאריך (יום א׳), קובעים שעה מדויקת עד הדקה (09:15–10:00) ומסמנים חזרה שבועית לכל החודש.',
    durationMs: 4400,
  },
  {
    id: 'do-day-animal',
    title: '3. ביצוע יום והזנת חיה',
    subtitle: 'שלב 3 בתסריט: תיעוד הפעילות שבוצעה',
    narration: 'ביום הפעילות עוברים לסדר יום, לוחצים על "ארנבת" כדי לתעד מה הבאנו, ומסמנים את הפעילות כ"בוצע ✓".',
    durationMs: 4200,
  },
  {
    id: 'prevent-repeat',
    title: '4. מניעת חזרה על חיה',
    subtitle: 'שלב 4 בתסריט: התראה חכמה בביקור הבא',
    narration: 'ביום ראשון הבא בגן סמדר המערכת מתריעה אוטומטית: "בביקור הקודם הבאת ארנבת" — ולכן בוחרים חיה אחרת (שרקן)!',
    durationMs: 4600,
  },
  {
    id: 'month-sync',
    title: '5. סנכרון חודש הבא',
    subtitle: 'שלב 5 בתסריט: העתקת לו״ז חודשי',
    narration: 'בסוף החודש לוחצים על "סנכרן לחודש הבא" — כל הימים והשעות עוברים אוטומטית עם תזכורת לחיות הקודמות.',
    durationMs: 4200,
  },
  {
    id: 'daily-report',
    title: '6. הפקת דו״ח יומי',
    subtitle: 'שלב 6 בתסריט: סיכום ערב לוואטסאפ והדפסה',
    narration: 'בערב לוחצים על "דו״ח יומי", רואים את כל הגנים, השעות, החיות ומספרי הטלפון — ומעתיקים או שולחים בוואטסאפ!',
    durationMs: 4600,
  },
];

export function DemoVideoPlayer() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [progress, setProgress] = useState(0); // 0..100 within current scene
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 1.5>(1);

  const currentScene = SCENES[sceneIndex];

  useEffect(() => {
    if (!isPlaying) return;

    const tickMs = 50;
    const step = (tickMs * speed * 100) / currentScene.durationMs;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          setSceneIndex((idx) => (idx + 1) % SCENES.length);
          return 0;
        }
        return prev + step;
      });
    }, tickMs);

    return () => clearInterval(timer);
  }, [isPlaying, speed, currentScene.durationMs]);

  const selectScene = (idx: number) => {
    setSceneIndex(idx);
    setProgress(0);
  };

  const handleRestart = () => {
    setSceneIndex(0);
    setProgress(0);
    setIsPlaying(true);
  };

  const totalProgress =
    ((sceneIndex + progress / 100) / SCENES.length) * 100;

  // Helpers for animated typing/steps within scenes
  const typedKgName = 'גן סמדר'.slice(
    0,
    Math.max(1, Math.round((Math.min(progress, 55) / 55) * 7))
  );
  const typedPhone = '052-4189021'.slice(
    0,
    Math.max(0, Math.round((Math.max(0, Math.min(progress - 30, 50)) / 50) * 11))
  );

  return (
    <section
      aria-label="סרטון הדגמה של תהליך העבודה באפליקציה"
      className="bg-[#0B1F16] text-white rounded-2xl border-2 border-[#0F764A] overflow-hidden shadow-lg"
    >
      {/* Video Top Chrome */}
      <div className="px-4 py-3 bg-[#064E3B] border-b border-white/15 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#FDE047] text-[#064E3B] font-bold text-xs">
            ▶
          </span>
          <div>
            <h3 className="font-display text-sm md:text-base font-bold text-white">
              סרטון הדגמה: תסריט עבודה מלא מההתחלה ועד הדו״ח
            </h3>
            <p className="text-[11px] text-[#A7F3D0]">
              {currentScene.subtitle}
            </p>
          </div>
        </div>

        <span className="tabular-nums text-xs font-semibold px-2.5 py-1 rounded-md bg-black/30 text-[#FDE047]">
          סצנה {sceneIndex + 1} מתוך {SCENES.length}
        </span>
      </div>

      {/* Simulated Screen Stage (16:9 feel) */}
      <div className="relative bg-gradient-to-br from-[#F4F7F2] to-[#E6F2EC] text-[#111C16] p-4 md:p-6 min-h-[300px] md:min-h-[340px] flex items-center justify-center overflow-hidden">
        {/* Mini App Window Frame */}
        <div className="w-full max-w-2xl bg-white rounded-xl border border-[#CBD5CE] shadow-md overflow-hidden relative">
          {/* Mini App Header */}
          <div className="px-3.5 py-2 bg-[#0F764A] text-white flex items-center justify-between text-xs">
            <span className="font-display font-bold">ממלכת החיות של גאולה</span>
            <div className="flex items-center gap-2">
              <span className="opacity-85 hidden sm:inline">לוח חודשי · שבועי · יומי</span>
              <span className="px-2 py-0.5 rounded bg-[#FDE047] text-[#064E3B] font-bold text-[11px]">
                דו״ח יומי
              </span>
            </div>
          </div>

          {/* Scene 1: Add Kindergarten */}
          {sceneIndex === 0 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-[#064E3B]">
                  <Building2 className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                  <span>הוספת גן חדש לרשימה</span>
                </div>
                <span className="text-[11px] text-[#3F4D44]">שלב 1 מתוך 6</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg border-2 border-[#0F764A] bg-[#ECFDF5]/40">
                  <div className="text-[11px] text-[#3F4D44] mb-1">שם הגן / הלקוח</div>
                  <div className="font-bold text-sm text-[#111C16] min-h-[20px]">
                    {typedKgName}
                    <span className="inline-block w-0.5 h-4 bg-[#0F764A] align-middle mr-0.5" />
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-[#CBD5CE] bg-white">
                  <div className="text-[11px] text-[#3F4D44] mb-1">מספר טלפון</div>
                  <div className="font-bold text-sm tabular-nums text-[#111C16] min-h-[20px]">
                    {typedPhone || '052-...'}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-[#0F764A] font-semibold">
                  {progress > 78 ? '✓ גן סמדר נשמר בהצלחה במאגר הגנים!' : 'מזינים פרטי קשר לשמירה קבועה...'}
                </span>
                <span
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-transform ${
                    progress > 75
                      ? 'bg-[#065F46] text-white scale-95'
                      : 'bg-[#0F764A] text-white'
                  }`}
                >
                  שמור גן
                </span>
              </div>
            </div>
          )}

          {/* Scene 2: Set Date & Exact Minute Times */}
          {sceneIndex === 1 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#064E3B]">
                <CalendarDays className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                <span>קביעת תאריך ושעות מדויקות (עד הדקה)</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg border border-[#CBD5CE] bg-[#F4F7F2]">
                  <div className="text-[11px] text-[#3F4D44]">תאריך</div>
                  <div className="font-bold tabular-nums mt-0.5">יום א׳ · 06/12</div>
                </div>
                <div className="p-2.5 rounded-lg border-2 border-[#0F764A] bg-[#ECFDF5]">
                  <div className="text-[11px] text-[#065F46]">התחלה</div>
                  <div className="font-bold tabular-nums text-sm mt-0.5">09:15</div>
                </div>
                <div className="p-2.5 rounded-lg border-2 border-[#0F764A] bg-[#ECFDF5]">
                  <div className="text-[11px] text-[#065F46]">סיום</div>
                  <div className="font-bold tabular-nums text-sm mt-0.5">
                    {progress > 40 ? '10:00' : '09:45'}
                  </div>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                  progress > 55
                    ? 'bg-[#ECFDF5] border-[#0F764A] text-[#064E3B] font-semibold'
                    : 'bg-[#F4F7F2] border-[#CBD5CE] text-[#3F4D44]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-[#0F764A] shrink-0" aria-hidden="true" />
                <span>
                  {progress > 55
                    ? 'שובץ קבוע לכל ימי א׳ בחודש (4 תאריכים)!'
                    : 'אפשר לשבץ קבוע לכל ימי ראשון בחודש בלחיצה אחת'}
                </span>
              </div>
            </div>
          )}

          {/* Scene 3: Complete Activity & Select Animal */}
          {sceneIndex === 2 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-[#3F4D44] tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#0F764A]" aria-hidden="true" />
                    <span>09:15–10:00 · גן ילדים</span>
                  </div>
                  <div className="font-display text-base font-bold">גן סמדר</div>
                </div>
                <span
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                    progress > 65
                      ? 'bg-[#0F764A] text-white'
                      : 'bg-[#F4F7F2] text-[#111C16] border border-[#CBD5CE]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{progress > 65 ? 'בוצע ✓' : 'סמן כבוצע'}</span>
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#111C16]">
                  איזו חיה הבאת היום לגן?
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {['ארנבת', 'שרקן', 'צב יבשה', 'תוכי'].map((ani) => {
                    const selected = ani === 'ארנבת' && progress > 30;
                    return (
                      <span
                        key={ani}
                        className={`px-3 py-1.5 rounded-lg border font-semibold ${
                          selected
                            ? 'bg-[#0F764A] border-[#0F764A] text-white'
                            : 'bg-white border-[#CBD5CE] text-[#111C16]'
                        }`}
                      >
                        {ani} {selected ? '✓' : ''}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Scene 4: Next Visit Repeat Alert */}
          {sceneIndex === 3 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-[#3F4D44]">
                <span className="font-bold text-[#111C16]">יום ראשון הבא · גן סמדר (09:15)</span>
                <span>בדיקת היסטוריה אוטומטית</span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#FEF3C7] border border-[#F59E0B] text-xs text-[#78350F] flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                <span>בביקור הקודם בגן סמדר (06/12) הבאת: ארנבת — אל תחזרי עליה!</span>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-3 py-1.5 rounded-lg border border-[#F59E0B] bg-[#FFFBEB] text-[#92400E] font-semibold">
                  ארנבת (הובאה לאחרונה)
                </span>
                <span
                  className={`px-3 py-1.5 rounded-lg border font-bold ${
                    progress > 45
                      ? 'bg-[#0F764A] border-[#0F764A] text-white'
                      : 'bg-white border-[#CBD5CE] text-[#111C16]'
                  }`}
                >
                  שרקן {progress > 45 ? '✓ נבחר להיום!' : ''}
                </span>
                <span className="px-3 py-1.5 rounded-lg border border-[#CBD5CE] bg-white text-[#111C16]">
                  צב יבשה
                </span>
              </div>
            </div>
          )}

          {/* Scene 5: Month-to-Month Sync */}
          {sceneIndex === 4 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-[#064E3B]">
                  <RefreshCw className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                  <span>סנכרון חודש הבא לפי החודש הנוכחי</span>
                </div>
                <span className="text-xs font-bold text-[#0F764A]">
                  {progress > 60 ? '✓ סונכרן!' : 'תצוגה מקדימה'}
                </span>
              </div>

              <div className="border border-[#CBD5CE] rounded-lg divide-y divide-[#E2E8E3] text-xs">
                <div className="p-2 flex items-center justify-between">
                  <span className="font-semibold">יום א׳ · 09:15 · גן סמדר</span>
                  <span className="text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded">
                    חיה קודמת: שרקן
                  </span>
                </div>
                <div className="p-2 flex items-center justify-between">
                  <span className="font-semibold">יום א׳ · 10:15 · מעון הדס</span>
                  <span className="text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded">
                    חיה קודמת: צב יבשה
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Scene 6: End-of-Day Report */}
          {sceneIndex === 5 && (
            <div className="p-4 md:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-display font-bold text-sm text-[#064E3B]">
                  <FileText className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                  <span>דו״ח יומי מסכם — סוף יום</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F764A] text-white text-[11px] font-bold">
                  <Copy className="w-3 h-3" aria-hidden="true" />
                  <span>{progress > 65 ? 'הועתק לוואטסאפ!' : 'העתק דו״ח'}</span>
                </span>
              </div>

              <div className="border border-[#CBD5CE] rounded-lg overflow-hidden text-[11px]">
                <div className="grid grid-cols-4 bg-[#F4F7F2] px-2.5 py-1.5 font-bold text-[#3F4D44]">
                  <span>שעה</span>
                  <span>גן</span>
                  <span>חיה</span>
                  <span>טלפון</span>
                </div>
                <div className="grid grid-cols-4 px-2.5 py-2 border-t border-[#E2E8E3] items-center">
                  <span className="tabular-nums font-bold">09:15–10:00</span>
                  <span className="font-semibold">גן סמדר</span>
                  <span className="text-[#0F764A] font-bold">ארנבת</span>
                  <span className="tabular-nums inline-flex items-center gap-0.5">
                    <Phone className="w-3 h-3 text-[#0F764A]" aria-hidden="true" />
                    052-4189021
                  </span>
                </div>
                <div className="grid grid-cols-4 px-2.5 py-2 border-t border-[#E2E8E3] items-center">
                  <span className="tabular-nums font-bold">10:30–11:15</span>
                  <span className="font-semibold">משפחתון שקד</span>
                  <span className="text-[#0F764A] font-bold">ברווזון</span>
                  <span className="tabular-nums inline-flex items-center gap-0.5">
                    <Phone className="w-3 h-3 text-[#0F764A]" aria-hidden="true" />
                    050-8941120
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Animated Cursor Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute transition-all duration-300 ease-out text-[#064E3B] drop-shadow-md"
            style={{
              left: `${18 + ((Math.sin(progress / 18) + 1) / 2) * 58}%`,
              top: `${32 + ((Math.cos(progress / 22) + 1) / 2) * 44}%`,
            }}
          >
            <MousePointer2 className="w-5 h-5 fill-[#FDE047] text-[#064E3B]" />
          </div>
        </div>
      </div>

      {/* Subtitles / Narration Box */}
      <div className="px-4 py-3 bg-[#09281B] border-t border-white/10 flex items-center gap-2.5 text-xs md:text-sm text-[#ECFDF5]">
        <PawPrint className="w-4 h-4 text-[#FDE047] shrink-0" aria-hidden="true" />
        <p className="leading-relaxed font-medium">{currentScene.narration}</p>
      </div>

      {/* Video Player Controls & Scene Timeline */}
      <div className="p-4 bg-[#071B12] space-y-3">
        {/* Continuous Scrub Bar */}
        <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#FDE047] transition-all duration-75"
            style={{ width: `${Math.min(100, Math.max(0, totalProgress))}%` }}
          />
        </div>

        {/* Transport Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-[#FDE047] hover:bg-[#FACC15] text-[#064E3B] text-xs font-bold cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>השהה סרטון</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>נגן סרטון</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>מההתחלה</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSpeed((s) => (s === 1 ? 1.5 : 1))}
            className="px-3 py-1.5 min-h-[36px] rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold tabular-nums text-[#FDE047] cursor-pointer"
          >
            מהירות: {speed}x
          </button>
        </div>

        {/* Scene Chapters */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 pt-1">
          {SCENES.map((scene, idx) => {
            const active = idx === sceneIndex;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => selectScene(idx)}
                className={`px-2.5 py-2 min-h-[40px] rounded-lg text-[11px] font-semibold text-right transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F764A] text-white border border-[#FDE047]'
                    : 'bg-white/8 text-white/80 hover:bg-white/15 border border-transparent'
                }`}
              >
                {scene.title}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
