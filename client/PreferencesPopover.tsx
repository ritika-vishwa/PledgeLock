import { Settings } from 'lucide-react';
import { useState } from 'react';
import type { Accent, Density, Preferences } from './types';

export default function PreferencesPopover({ prefs, onAccent, onDensity }: { prefs: Preferences; onAccent: (accent: Accent) => void; onDensity: (density: Density) => void }) {
  const [open, setOpen] = useState(false);
  return <div className="relative"><button type="button" className="btn h-8 border-zinc-800 text-zinc-300" onClick={() => setOpen((v) => !v)} aria-label="Display preferences"><Settings size={13} /></button>{open && <div className="absolute right-0 top-10 z-40 w-48 rounded-md border border-zinc-800 bg-zinc-950 p-3 shadow-xl"><label className="label">Accent</label><select className="field mt-1" value={prefs.accent} onChange={(e) => onAccent(e.target.value as Accent)}><option value="emerald">Emerald</option><option value="cyan">Cyan</option><option value="amber">Amber</option><option value="violet">Violet</option></select><label className="label mt-3 block">Density</label><select className="field mt-1" value={prefs.density} onChange={(e) => onDensity(e.target.value as Density)}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></div>}</div>;
}
