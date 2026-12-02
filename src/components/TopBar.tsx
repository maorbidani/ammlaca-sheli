import {
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  FileText,
  PawPrint,
} from 'lucide-react';
import { AppTab } from '../types';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenGuide: () => void;
  onOpenDailyReport: () => void;
  businessName: string;
}

const DESKTOP_NAV_ITEMS: { id: AppTab; label: string }[] = [
  { id: 'calendar', label: 'לוח חודשי' },
  { id: 'weekly', label: 'תצוגה שבועית' },
  { id: 'daily', label: 'סדר יום' },
  { id: 'kindergartens', label: 'גנים ולקוחות' },
  { id: 'animals', label: 'החיות שלי' },
];

const MOBILE_NAV_ITEMS: { id: AppTab; mobileLabel: string; icon: typeof CalendarDays }[] = [
  { id: 'calendar', mobileLabel: 'חודשי', icon: CalendarDays },
  { id: 'weekly', mobileLabel: 'שבועי', icon: CalendarRange },
  { id: 'daily', mobileLabel: 'יומי', icon: ClipboardList },
  { id: 'kindergartens', mobileLabel: 'גנים', icon: Building2 },
  { id: 'animals', mobileLabel: 'חיות', icon: PawPrint },
];

export function TopBar({
  activeTab,
  onSelectTab,
  onOpenGuide,
  onOpenDailyReport,
  businessName,
}: TopBarProps) {
  return (
    <>
      <header className="no-print sticky top-0 z-30 bg-[#0F764A] text-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-12 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Brand Wordmark (single text element) */}
          <button
            type="button"
            onClick={() => onSelectTab('calendar')}
            className="font-display text-base md:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047] rounded-md"
          >
            {businessName}
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="ניווט ראשי"
            className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium"
          >
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-2 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDE047] ${
                    isActive
                      ? 'border-[#FDE047] text-white font-bold'
                      : 'border-transparent text-white/85 hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenGuide}
              className="py-2 border-b-2 border-transparent text-white/85 hover:text-white hover:border-white/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FDE047]"
            >
              מדריך וסרטון
            </button>
          </nav>

          {/* Zone 3: Single Primary CTA (Daily Report) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenDailyReport}
              className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 md:py-2 min-h-[40px] text-xs md:text-sm font-bold text-[#064E3B] bg-[#FDE047] hover:bg-[#FACC15] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>דו״ח יומי</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone, 5 tabs, total sticky height <= 15% viewport) */}
      <nav
        aria-label="ניווט נייד"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#CBD5CE] shadow-md"
      >
        <div className="grid grid-cols-5 h-12">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] text-[11px] leading-none transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0F764A] font-bold bg-[#ECFDF5]/60'
                    : 'text-[#3F4D44] hover:text-[#111C16]'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" aria-hidden="true" />
                <span className="whitespace-nowrap">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
