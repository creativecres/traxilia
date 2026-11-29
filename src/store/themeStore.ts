import { create } from 'zustand';

export type StudioTheme = 'dark' | 'light';
export type ThemeMode = StudioTheme | 'system';

interface ThemeState {
  /** La preferencia guardada: 'light' | 'dark' | 'system'. */
  mode: ThemeMode;
  /** El tema resuelto aplicado al DOM ('system' se resuelve con el SO). */
  theme: StudioTheme;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setTheme: (theme: StudioTheme) => void;
}

const STORAGE_KEY = 'traxelia_theme';

const systemTheme = (): StudioTheme =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark';

const getInitialMode = (): ThemeMode => {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // fallback
  }
  return 'dark';
};

const resolve = (mode: ThemeMode): StudioTheme => (mode === 'system' ? systemTheme() : mode);

const THEME_COLOR: Record<StudioTheme, string> = {
  dark: '#07080d',
  light: '#f1f5f9',
};

const syncTracedrawSettings = (theme: StudioTheme) => {
  if (typeof window === 'undefined') return;
  try {
    const tdKey = 'tracedraw.settings';
    const raw = localStorage.getItem(tdKey);
    let s: Record<string, unknown> = {};
    if (raw) {
      try {
        s = JSON.parse(raw);
      } catch {
        s = {};
      }
    }
    s.theme = theme;
    s.colored_icons = true;
    localStorage.setItem(tdKey, JSON.stringify(s));
  } catch {
    // storage not available
  }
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
  syncTracedrawSettings(theme);
};

// Initialize theme on initial script execution
if (typeof window !== 'undefined') {
  applyThemeToDOM(resolve(getInitialMode()));
}

export const useThemeStore = create<ThemeState>((set, get) => {
  const commit = (mode: ThemeMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // storage unavailable
    }
    const theme = resolve(mode);
    applyThemeToDOM(theme);
    set({ mode, theme });
  };
  return {
    mode: getInitialMode(),
    theme: resolve(getInitialMode()),
    setMode: commit,
    toggleTheme: () => {
      const order: ThemeMode[] = ['dark', 'light', 'system'];
      const next = order[(order.indexOf(get().mode) + 1) % order.length];
      commit(next);
    },
    setTheme: (theme: StudioTheme) => commit(theme),
  };
});

// Re-resolve 'system' when the OS preference flips.
if (typeof window !== 'undefined' && window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  mq.addEventListener?.('change', () => {
    const { mode } = useThemeStore.getState();
    if (mode === 'system') {
      const theme = systemTheme();
      applyThemeToDOM(theme);
      useThemeStore.setState({ theme });
    }
  });
}

// Theme changes made inside the editor iframe share our localStorage
// (same origin): apply them to the host shell too.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      const v = e.newValue;
      if (v === 'light' || v === 'dark' || v === 'system') {
        const { mode } = useThemeStore.getState();
        if (v !== mode) useThemeStore.getState().setMode(v);
      }
    } else if (e.key === 'tracedraw.settings' && e.newValue) {
      try {
        const s = JSON.parse(e.newValue);
        if (s.theme === 'light' || s.theme === 'dark') {
          const { theme } = useThemeStore.getState();
          if (s.theme !== theme) useThemeStore.getState().setTheme(s.theme);
        }
      } catch {}
    }
  });

  window.addEventListener('message', (e) => {
    if (e.data?.type === 'TRAXELIA_THEME_CHANGED') {
      const v = e.data.theme;
      if (v === 'light' || v === 'dark') {
        const { theme } = useThemeStore.getState();
        if (v !== theme) {
          useThemeStore.getState().setTheme(v);
        }
      }
    }
  });
}
