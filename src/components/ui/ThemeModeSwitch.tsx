import { Moon, Sun } from 'lucide-react';
import { useThemeStore, type StudioTheme } from '../../store/themeStore';

interface ThemeModeSwitchProps {
  compact?: boolean;
}

/** El lado marcado es el tema que está pintado. Pulsar un lado aplica ese tema. */
export function ThemeModeSwitch({ compact = false }: ThemeModeSwitchProps) {
  const { theme, setTheme } = useThemeStore();
  const choose = (next: StudioTheme) => {
    if (next !== theme) setTheme(next);
  };

  return (
    <div
      id="studio-theme-switch"
      role="group"
      aria-label="Tema de la herramienta"
      className="flex items-center rounded-xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-0.5 shrink-0"
    >
      <button
        id="btn-theme-light"
        type="button"
        aria-pressed={theme === 'light'}
        onClick={() => choose('light')}
        title="Modo claro"
        className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold cursor-pointer ${
          theme === 'light'
            ? 'bg-sky-100 text-[#0b1220] shadow-sm ring-1 ring-sky-700'
            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)]'
        }`}
      >
        <Sun size={14} className={theme === 'light' ? 'text-amber-600' : 'text-amber-500'} />
        <span className={compact ? 'sr-only' : 'hidden sm:inline'}>Claro</span>
      </button>
      <button
        id="btn-theme-dark"
        type="button"
        aria-pressed={theme === 'dark'}
        onClick={() => choose('dark')}
        title="Modo oscuro"
        className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold cursor-pointer ${
          theme === 'dark'
            ? 'bg-[#0b1220] text-white shadow-sm ring-1 ring-cyan-300/70'
            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)]'
        }`}
      >
        <Moon size={14} className={theme === 'dark' ? 'text-cyan-200' : 'text-slate-400'} />
        <span className={compact ? 'sr-only' : 'hidden sm:inline'}>Oscuro</span>
      </button>
    </div>
  );
}
