import { create } from 'zustand';

export type StudioTheme = 'dark' | 'light';

interface ThemeState {
  theme: StudioTheme;
  toggleTheme: () => void;
  setTheme: (theme: StudioTheme) => void;
}

const STORAGE_KEY = 'lcspro_studio_theme';

const getInitialTheme = (): StudioTheme => {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // fallback
  }
  return 'dark';
};

const THEME_COLOR: Record<StudioTheme, string> = {
  dark: '#07080d',
  light: '#f1f5f9',
};

const applyThemeToDOM = (theme: StudioTheme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  if (theme === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  } else {
    root.classList.add('dark');
    root.classList.remove('light');
    root.style.colorScheme = 'dark';
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLOR[theme]);
  root.style.removeProperty('--canvas-artboard-bg');
};

// Initialize theme on initial script execution
if (typeof window !== 'undefined') {
  applyThemeToDOM(getInitialTheme());
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: getInitialTheme(),
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable
    }
    applyThemeToDOM(next);
    set({ theme: next });
  },
  setTheme: (theme: StudioTheme) => {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // storage unavailable
    }
    applyThemeToDOM(theme);
    set({ theme });
  },
}));
