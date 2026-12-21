import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ScrollToTopButtonProps {
  onVisibilityChange?: (visible: boolean) => void;
}

const SCROLL_THRESHOLD = 60;

export function ScrollToTopButton({ onVisibilityChange }: ScrollToTopButtonProps) {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.scrollY > SCROLL_THRESHOLD;
  });

  useEffect(() => {
    const updateVisibility = () => {
      const nextVisible =
        (window.scrollY ||
          document.documentElement.scrollTop ||
          document.body.scrollTop ||
          0) > SCROLL_THRESHOLD;
      setVisible((prev) => {
        if (prev !== nextVisible) {
          onVisibilityChange?.(nextVisible);
        }
        return nextVisible;
      });
    };

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateVisibility);
    };
  }, [onVisibilityChange]);

  if (!visible) return null;

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleScrollToTop}
      aria-label="חזרה לראש הדף"
      title="חזרה לראש הדף"
      className="no-print fixed bottom-16 md:bottom-6 left-1/2 -translate-x-1/2 z-40 w-12 h-12 rounded-full bg-[#0F764A] hover:bg-[#0B5A38] text-white border-2 border-white shadow-lg flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FDE047]"
    >
      <ArrowUp className="w-5 h-5 stroke-[2.5]" aria-hidden="true" />
    </button>
  );
}
