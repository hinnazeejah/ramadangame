// Progress persistence. localStorage can throw (private mode, quotas, disabled storage),
// so every access is wrapped and the game keeps working in memory if it fails.
const KEY = 'ramadan-nights-v1';

export const defaultSave = () => ({
  unlocked: 1, // highest chapter index unlocked (1-based)
  completed: {}, // chapterId -> per-chapter record
  settings: { sound: true, mode: 'music', volume: 0.8 },
});

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw);
    const d = defaultSave();
    return { ...d, ...data, settings: { ...d.settings, ...(data.settings || {}) }, completed: data.completed || {} };
  } catch (e) {
    return defaultSave();
  }
}

export function writeSave(data) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

// totals across all completed chapters (best record per chapter)
export function totals(save) {
  const t = { prayers: 0, taraweeh: 0, tahajjud: 0, dates: 0, deeds: 0, postcards: 0, nightLights: 0, golden: 0, chapters: 0 };
  for (const rec of Object.values(save.completed)) {
    t.chapters++;
    for (const k of Object.keys(t)) if (k !== 'chapters') t[k] += rec[k] || 0;
  }
  return t;
}

// lanterns hang in her window: one per 5 Night Lights
export const lanternsFor = (nightLights) => Math.floor(nightLights / 5);
