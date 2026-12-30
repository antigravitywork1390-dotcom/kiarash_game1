export type ColorThemeId =
  | 'blue'
  | 'crimson'
  | 'emerald'
  | 'violet'
  | 'amber'
  | 'cyan'
  | 'rose'
  | 'orange'
  | 'lime'
  | 'indigo';

export interface ColorThemeOption {
  id: ColorThemeId;
  label: string;
  defaultMode: 'dark' | 'light';
  swatchPrimary: string;
  swatchSecondary: string;
  swatchBgDark: string;
  swatchBgLight: string;
}

export const COLOR_THEME_STORAGE_KEY = 'gw_color_theme_v1';

export const COLOR_THEMES: ColorThemeOption[] = [
  {
    id: 'blue',
    label: 'آبی نئون',
    defaultMode: 'dark',
    swatchPrimary: '#60a5fa',
    swatchSecondary: '#1d4ed8',
    swatchBgDark: '#0b0e17',
    swatchBgLight: '#f4f8ff',
  },
  {
    id: 'crimson',
    label: 'قرمز یاقوتی',
    defaultMode: 'light',
    swatchPrimary: '#dc2626',
    swatchSecondary: '#991b1b',
    swatchBgDark: '#140b0e',
    swatchBgLight: '#fbf8f3',
  },
  {
    id: 'emerald',
    label: 'سبز زمردی',
    defaultMode: 'dark',
    swatchPrimary: '#34d399',
    swatchSecondary: '#059669',
    swatchBgDark: '#071411',
    swatchBgLight: '#f2fbf7',
  },
  {
    id: 'violet',
    label: 'بنفش کهکشانی',
    defaultMode: 'dark',
    swatchPrimary: '#a78bfa',
    swatchSecondary: '#7c3aed',
    swatchBgDark: '#0e0a1a',
    swatchBgLight: '#f8f5ff',
  },
  {
    id: 'amber',
    label: 'طلایی کهربایی',
    defaultMode: 'dark',
    swatchPrimary: '#fbbf24',
    swatchSecondary: '#d97706',
    swatchBgDark: '#141008',
    swatchBgLight: '#fffaf0',
  },
  {
    id: 'cyan',
    label: 'فیروزه‌ای کیارش',
    defaultMode: 'dark',
    swatchPrimary: '#19D5E8',
    swatchSecondary: '#2779FF',
    swatchBgDark: '#07131B',
    swatchBgLight: '#f0f8fb',
  },
  {
    id: 'rose',
    label: 'صورتی سایبری',
    defaultMode: 'dark',
    swatchPrimary: '#fb7185',
    swatchSecondary: '#e11d48',
    swatchBgDark: '#160a12',
    swatchBgLight: '#fff5f7',
  },
  {
    id: 'orange',
    label: 'نارنجی آتشی',
    defaultMode: 'light',
    swatchPrimary: '#ea580c',
    swatchSecondary: '#c2410c',
    swatchBgDark: '#170d08',
    swatchBgLight: '#fff7f2',
  },
  {
    id: 'lime',
    label: 'سبز فسفری',
    defaultMode: 'dark',
    swatchPrimary: '#a3e635',
    swatchSecondary: '#65a30d',
    swatchBgDark: '#0c1307',
    swatchBgLight: '#f7fee7',
  },
  {
    id: 'indigo',
    label: 'نیلی شب‌تاب',
    defaultMode: 'dark',
    swatchPrimary: '#818cf8',
    swatchSecondary: '#4f46e5',
    swatchBgDark: '#090b1a',
    swatchBgLight: '#f3f4ff',
  },
];

export function resolveColorTheme(id?: string | null): ColorThemeOption {
  const clean = (id || '').trim().toLowerCase();
  return COLOR_THEMES.find((t) => t.id === clean) || COLOR_THEMES.find((t) => t.id === 'cyan') || COLOR_THEMES[0];
}

export function loadInitialColorTheme(isDarkFallback: boolean): ColorThemeId {
  try {
    const saved = localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (saved && COLOR_THEMES.some((t) => t.id === saved)) {
      return saved as ColorThemeId;
    }
  } catch {
    // ignore storage errors
  }
  return isDarkFallback ? 'cyan' : 'cyan';
}

export function applyColorThemeToDocument(themeId: ColorThemeId, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.gwTheme = themeId;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
