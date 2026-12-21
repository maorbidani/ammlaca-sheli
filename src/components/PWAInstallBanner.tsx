import {
  Download,
  ExternalLink,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallBannerProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallBannerProps) {
  const { isInstallable, isInstalled, isIOS, isIOSChrome, isInIframe, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const res = await install();
      if (res === 'accepted') return;
    }
    setShowGuideModal(true);
  };

  const guideModal = showGuideModal && (
    <div
      className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border-2 border-[#0F764A]/30 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-[#ECFDF5] border-b border-[#A7F3D0] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="אייקון האפליקציה הממלכה שלי"
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-xl border border-[#0F764A]/20 bg-white shadow-xs object-contain"
            />
            <div>
              <h3
                id="install-guide-title"
                className="font-display text-base font-bold text-[#064E3B]"
              >
                התקנת &quot;הממלכה שלי&quot; לדף הבית
              </h3>
              <p className="text-xs text-[#047857]">
                {isIOS
                  ? 'הוראות הוספה מהירות למכשירי אייפון ואייפד'
                  : 'גישה מהירה מהמסך הראשי כאפליקציה'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="סגור"
            onClick={() => setShowGuideModal(false)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-sm text-[#111C16]">
          {isIOS ? (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#78350F] leading-relaxed">
                באייפון ובאייפד מערכת ההפעלה של אפל מאפשרת הוספה למסך הבית דרך כפתור השיתוף של הדפדפן (בניגוד לאנדרואיד שמתקין בלחיצה אחת).
              </div>

              <ol className="space-y-3">
                <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE]">
                  <span className="w-6 h-6 rounded-full bg-[#0F764A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <span>
                    לחצי על כפתור ה<strong>שיתוף</strong> (
                    <Share
                      className="w-4 h-4 inline text-[#0F764A] mx-0.5"
                      aria-hidden="true"
                    />
                    ){' '}
                    {isIOSChrome
                      ? 'בשורת הכתובת למעלה בדפדפן Chrome.'
                      : 'בסרגל התחתון של דפדפן Safari.'}
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE]">
                  <span className="w-6 h-6 rounded-full bg-[#0F764A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <span>
                    גללי למטה בתפריט ובחרי{' '}
                    <strong className="inline-flex items-center gap-1">
                      <PlusSquare className="w-4 h-4 text-[#0F764A]" aria-hidden="true" />
                      הוסף למסך הבית (Add to Home Screen)
                    </strong>
                    .
                  </span>
                </li>
                <li className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#F4F7F2] border border-[#CBD5CE]">
                  <span className="w-6 h-6 rounded-full bg-[#0F764A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <span>
                    לחצי על <strong>&quot;הוסף&quot;</strong> בפינה העליונה — האייקון{' '}
                    <strong>הממלכה שלי</strong> יופיע מיד בדף הבית!
                  </span>
                </li>
              </ol>
            </div>
          ) : isInIframe ? (
            <div className="space-y-3">
              <p className="leading-relaxed">
                כדי שהדפדפן יתקין את האפליקציה ישירות לדף הבית בלחיצה אחת, יש לפתוח אותה קודם בחלון דפדפן עצמאי (מחוץ למסך התצוגה):
              </p>
              <a
                href={
                  typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.href)
                    ? window.location.href
                    : '/'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#0F764A] hover:bg-[#0B5A38] text-white font-bold rounded-xl transition-colors"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>פתח להתקנה ישירה בדף הבית</span>
              </a>
              <p className="text-xs text-[#47554D]">
                לאחר הפתיחה בחלון החדש, לחצי על כפתור <strong>&quot;התקן אותי כאפליקציה&quot;</strong> או על תפריט הדפדפן ⋮ ובחרי <strong>הוסף למסך הבית</strong>.
              </p>
            </div>
          ) : (
            <ol className="space-y-3 list-decimal list-inside">
              <li>פתחי את תפריט הדפדפן (⋮ בפינה העליונה בכרום).</li>
              <li>
                בחרי באפשרות <strong>&quot;התקן אפליקציה&quot;</strong> או{' '}
                <strong>&quot;הוסף למסך הבית&quot;</strong>.
              </li>
              <li>
                אשרי את ההתקנה — האייקון <strong>&quot;הממלכה שלי&quot;</strong> יתווסף ישירות למסך הבית.
              </li>
            </ol>
          )}

          <button
            type="button"
            onClick={() => setShowGuideModal(false)}
            className="w-full min-h-[44px] py-2.5 bg-[#F4F7F2] hover:bg-[#E4EBE1] text-[#111C16] font-semibold rounded-xl border border-[#CBD5CE] transition-colors cursor-pointer"
          >
            הבנתי, סגור
          </button>
        </div>
      </div>
    </div>
  );

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl shadow-xs transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F764A]"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>התקן אותי כאפליקציה</span>
        </button>
        {guideModal}
      </>
    );
  }

  if (dismissedBanner) {
    return guideModal;
  }

  return (
    <>
      <section
        aria-label="התקנת האפליקציה למסך הבית"
        className="no-print bg-gradient-to-l from-[#ECFDF5] via-[#F7FEE7] to-[#FFFBEB] border-2 border-[#0F764A]/25 rounded-2xl p-3.5 md:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <img
            src="/pwa-192x192.png"
            alt="לוגו האפליקציה הממלכה שלי"
            referrerPolicy="no-referrer"
            className="w-12 h-12 md:w-14 md:h-14 rounded-xl border border-[#0F764A]/25 bg-white shadow-xs shrink-0 object-contain"
          />
          <div className="min-w-0">
            <h2 className="font-display text-sm md:text-base font-bold text-[#064E3B] truncate">
              הממלכה שלי — יומן העבודה של גאולה
            </h2>
            <p className="text-xs md:text-sm text-[#1E3A2F]">
              {isIOS
                ? 'הוסיפי למסך הבית באייפון בכפתור אחד פשוט לגישה מהירה.'
                : 'התקיני ישירות לדף הבית של הטלפון או המחשב לגישה מהירה בלחיצה אחת.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleInstallClick}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0F764A] hover:bg-[#0B5A38] text-white text-sm font-bold rounded-xl shadow-xs transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F764A]"
          >
            <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>התקן אותי כאפליקציה</span>
          </button>

          <button
            type="button"
            aria-label="הסתר הודעת התקנה"
            onClick={() => setDismissedBanner(true)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#47554D] hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </section>
      {guideModal}
    </>
  );
}
