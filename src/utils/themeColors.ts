import { ActivityType } from '../types';

export interface ActivityTypeTheme {
  surface: string;
  border: string;
  text: string;
  accentBar: string;
}

/**
 * High-contrast WCAG AA vibrant semantic color tokens by activity type.
 * Always paired with explicit Hebrew type label text, never color alone.
 */
export const ACTIVITY_TYPE_THEMES: Record<ActivityType, ActivityTypeTheme> = {
  'גן ילדים': {
    surface: 'bg-[#ECFDF5]',
    border: 'border-[#6EE7B7]',
    text: 'text-[#065F46]',
    accentBar: 'bg-[#0F764A]',
  },
  'מעון': {
    surface: 'bg-[#EFF6FF]',
    border: 'border-[#93C5FD]',
    text: 'text-[#1E40AF]',
    accentBar: 'bg-[#1D4ED8]',
  },
  'משפחתון': {
    surface: 'bg-[#FFFBEB]',
    border: 'border-[#FCD34D]',
    text: 'text-[#92400E]',
    accentBar: 'bg-[#D97706]',
  },
  'חוג': {
    surface: 'bg-[#F5F3FF]',
    border: 'border-[#C4B5FD]',
    text: 'text-[#5B21B6]',
    accentBar: 'bg-[#7C3AED]',
  },
  'יום הולדת': {
    surface: 'bg-[#FFF1F2]',
    border: 'border-[#FDA4AF]',
    text: 'text-[#9F1239]',
    accentBar: 'bg-[#BE123C]',
  },
  'קייטנה': {
    surface: 'bg-[#F0FDFA]',
    border: 'border-[#5EEAD4]',
    text: 'text-[#115E59]',
    accentBar: 'bg-[#0D9488]',
  },
};

export function getActivityTypeTheme(type?: ActivityType): ActivityTypeTheme {
  if (!type) return ACTIVITY_TYPE_THEMES['גן ילדים'];
  return ACTIVITY_TYPE_THEMES[type] || ACTIVITY_TYPE_THEMES['גן ילדים'];
}
