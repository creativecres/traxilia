import React, { useEffect, useState } from 'react';
import { Download, Loader2, Sparkles, X } from 'lucide-react';

interface UpdateCheckInfo {
  available: boolean;
  current_version: string;
  version?: string | null;
  body?: string | null;
}

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInvoke(): TauriInternals['invoke'] | null {
  if (typeof window === 'undefined') return null;
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  return typeof internals?.invoke === 'function' ? internals.invoke.bind(internals) : null;
}

export const DesktopUpdaterBanner: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckInfo | null>(null);
  const [installing, setInstalling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const invoke = getTauriInvoke();
    if (!invoke) return;

    const timer = window.setTimeout(() => {
      void invoke<UpdateCheckInfo>('check_desktop_update')
        .then((res) => {
          if (res?.available && res.version) {
            setUpdateInfo(res);
          }
        })
        .catch(() => {
          // Offline or no update available — fail silently
        });
    }, 3500);

    return () => window.clearTimeout(timer);
  }, []);

  if (!updateInfo || dismissed) return null;

  const handleInstall = async () => {
    const invoke = getTauriInvoke();
    if (!invoke) return;
    setInstalling(true);
    setErrorMsg(null);
    try {
      await invoke('install_desktop_update');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setInstalling(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] max-w-sm rounded-2xl border border-cyan-400/40 bg-[#0A0E2E]/95 text-white shadow-2xl backdrop-blur-md p-4 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-bold tracking-wide text-cyan-300 uppercase">
            Actualización TRAXELIA v{updateInfo.version}
          </span>
        </div>
        {!installing && (
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        {updateInfo.body ||
          `Hay una nueva versión disponible (actual: v${updateInfo.current_version}). Se verificará la firma digital y la app se reiniciará sola.`}
      </p>

      {errorMsg && (
        <div className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-2.5 py-1.5">
          {errorMsg}
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => void handleInstall()}
          disabled={installing}
          className="flex-1 px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          {installing ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Descargando e instalando...</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>Actualizar ahora</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
