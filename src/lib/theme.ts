import type { ThemeMode, ThemePeriod, WebsiteConfigContent } from '../types';

export interface ThemeMeta {
  id: ThemePeriod;
  label: string;
  edition: string;
  hoursLabel: string;
  moodLine: string;
  isDark: boolean;
  swatchPrimary: string;
  swatchAccent: string;
}

export const THEME_STORAGE_KEY = 'qinglan-theme-mode';

export const THEME_META: Record<ThemePeriod, ThemeMeta> = {
  morning: {
    id: 'morning',
    label: 'Morning',
    edition: 'Celadon Mist',
    hoursLabel: '05:00 – 11:59',
    moodLine: 'First-flush Longjing tea, hand-pleated dim sum, and quiet courtyard light.',
    isDark: false,
    swatchPrimary: '#F5F4EE',
    swatchAccent: '#275849',
  },
  afternoon: {
    id: 'afternoon',
    label: 'Afternoon',
    edition: 'Terracotta Courtyard',
    hoursLabel: '12:00 – 16:59',
    moodLine: 'Roaring carbon-steel woks, hand-pulled noodles, and sunlit sandstone warmth.',
    isDark: false,
    swatchPrimary: '#F7EFE5',
    swatchAccent: '#B34B2B',
  },
  evening: {
    id: 'evening',
    label: 'Evening',
    edition: 'Amber Lantern',
    hoursLabel: '17:00 – 19:59',
    moodLine: 'Dusk settles across walnut screens as carved Peking duck leaves the hearth.',
    isDark: true,
    swatchPrimary: '#21161B',
    swatchAccent: '#D68A59',
  },
  night: {
    id: 'night',
    label: 'Night',
    edition: 'Midnight Jade',
    hoursLabel: '20:00 – 04:59',
    moodLine: 'Intimate late-night hearth dining, aged Shaoxing wine, and shadow-lit porcelain.',
    isDark: true,
    swatchPrimary: '#0C1417',
    swatchAccent: '#52A48E',
  },
};

export function detectLocalTimePeriod(
  date: Date = new Date(),
  schedule?: WebsiteConfigContent['design']['themeSchedule']
): ThemePeriod {
  if (schedule && schedule.manualOverride && schedule.manualOverride !== 'none') {
    return schedule.manualOverride;
  }
  const hour = date.getHours();
  const m = schedule?.morningStart ?? 5;
  const a = schedule?.afternoonStart ?? 12;
  const e = schedule?.eveningStart ?? 17;
  const n = schedule?.nightStart ?? 20;
  if (hour >= m && hour < a) return 'morning';
  if (hour >= a && hour < e) return 'afternoon';
  if (hour >= e && hour < n) return 'evening';
  return 'night';
}

export function readStoredThemeMode(): ThemeMode {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'auto' || val === 'morning' || val === 'afternoon' || val === 'evening' || val === 'night') {
      return val;
    }
  } catch {
    // ignore storage access issues
  }
  return 'auto';
}

export function persistThemeMode(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage access issues
  }
}

export function applyThemeToDocument(
  period: ThemePeriod,
  design?: WebsiteConfigContent['design']
): void {
  const root = document.documentElement;
  root.setAttribute('data-theme', period);

  const customPalette = design?.themes?.[period];
  const isDark = customPalette ? customPalette.isDark : THEME_META[period].isDark;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  if (customPalette) {
    root.style.setProperty('--ql-bg', customPalette.bg);
    root.style.setProperty('--ql-surface', customPalette.surface);
    root.style.setProperty('--ql-elevated', customPalette.elevated);
    root.style.setProperty('--ql-ink', customPalette.ink);
    root.style.setProperty('--ql-muted', customPalette.muted);
    root.style.setProperty('--ql-border', customPalette.border);
    root.style.setProperty('--ql-accent', customPalette.accent);
    root.style.setProperty('--ql-accent-hover', customPalette.accentHover);
    root.style.setProperty('--ql-accent-ink', customPalette.accentInk);
    root.style.setProperty('--ql-secondary', customPalette.secondary);
    root.style.setProperty(
      '--ql-photo-filter',
      `brightness(${customPalette.photoBrightness}) saturate(${customPalette.photoSaturate})`
    );
  }

  if (design?.typography) {
    root.style.setProperty('--font-display', `"${design.typography.displayFont}", Georgia, serif`);
    root.style.setProperty('--font-sans', `"${design.typography.bodyFont}", system-ui, sans-serif`);
  }

  if (design?.components) {
    const shadow =
      design.components.cardShadow === 'flat'
        ? 'none'
        : design.components.cardShadow === 'elevated'
        ? '0 26px 65px -20px rgba(0,0,0,0.34)'
        : isDark
        ? '0 24px 60px -24px rgba(0,0,0,0.65)'
        : '0 18px 45px -24px rgba(26,38,33,0.18)';
    root.style.setProperty('--ql-card-shadow', shadow);
  }
}
