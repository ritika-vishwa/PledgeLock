import { useEffect, useState } from 'react';
import type { Accent, Density, Preferences } from './types';

export function usePreferences() {
  const [prefs, setPrefs] = useState<Preferences>(() => {
    try { return JSON.parse(localStorage.getItem('pledgelock-prefs') ?? '') as Preferences; } catch { return { accent: 'emerald', density: 'comfortable' }; }
  });
  useEffect(() => { localStorage.setItem('pledgelock-prefs', JSON.stringify(prefs)); document.documentElement.dataset.accent = prefs.accent; document.documentElement.dataset.density = prefs.density; }, [prefs]);
  return { prefs, setAccent: (accent: Accent) => setPrefs((p) => ({ ...p, accent })), setDensity: (density: Density) => setPrefs((p) => ({ ...p, density })) };
}
