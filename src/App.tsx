import { useCallback, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { LightPreset } from './data/dossiers';
import { WorkspaceApp } from './components/WorkspaceApp';

const STORAGE_LIGHT = 'pressbook_light_v4';

const LIGHT_LABELS: Record<LightPreset, string> = {
  daylight: 'Siang',
  warm: 'Hangat',
  dusk: 'Senja',
};

function loadSavedLight(): LightPreset {
  try {
    const raw = localStorage.getItem(STORAGE_LIGHT);
    if (raw === 'daylight' || raw === 'warm' || raw === 'dusk') return raw;
  } catch {
    // ignore storage errors
  }
  return 'warm';
}

export default function App() {
  const [lightPreset, setLightPreset] = useState<LightPreset>(loadSavedLight);
  const [reducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIGHT, lightPreset);
    } catch {
      // ignore storage quota errors
    }
  }, [lightPreset]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const handleCycleLight = useCallback(() => {
    const order: LightPreset[] = ['daylight', 'warm', 'dusk'];
    setLightPreset((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length];
      notify(`Pencahayaan panggung: ${LIGHT_LABELS[next]}`);
      return next;
    });
  }, [notify]);

  return (
    <div
      className={`min-h-screen bg-[#280B0F] text-[#F5EFE6] ${reducedMotion ? 'reduced-motion' : ''}`}
    >
      <WorkspaceApp
        initialTab="home"
        lightPreset={lightPreset}
        reducedMotion={reducedMotion}
        onCycleLight={handleCycleLight}
        onNotify={notify}
      />

      {/* Clean Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-2xl border border-[#C6B39A]/35 bg-[#3B1319]/95 backdrop-blur-xl px-4 py-3 font-mono-ui text-xs text-[#F5EFE6] shadow-[0_18px_40px_-14px_rgba(12,2,4,0.85)] flex items-center gap-2"
        >
          <Check
            className="w-3.5 h-3.5 text-[#C6B39A]"
            aria-hidden="true"
          />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
