// ==========================================================================
// storage.js — Persistence layer (wraps localStorage)
// All keys are namespaced under "comfort-dashboard:" to avoid collisions.
// ==========================================================================

const NAMESPACE = 'comfort-dashboard';
const memoryFallback = new Map();
let storageAvailable = true;

// Feature-detect localStorage (private browsing / disabled storage safe).
try {
  const testKey = `${NAMESPACE}:__test__`;
  window.localStorage.setItem(testKey, '1');
  window.localStorage.removeItem(testKey);
} catch (_) {
  storageAvailable = false;
}

function key(name) {
  return `${NAMESPACE}:${name}`;
}

function readRaw(name) {
  if (!storageAvailable) return memoryFallback.get(name) ?? null;
  return window.localStorage.getItem(key(name));
}

function writeRaw(name, value) {
  if (!storageAvailable) {
    memoryFallback.set(name, value);
    return;
  }
  try {
    window.localStorage.setItem(key(name), value);
  } catch (_) {
    // Storage full or blocked mid-session — fall back gracefully.
    memoryFallback.set(name, value);
  }
}

export const Storage = {
  /** Get a JSON value, or `fallback` if missing/unparseable. */
  get(name, fallback = null) {
    const raw = readRaw(name);
    if (raw === null || raw === undefined) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  },

  /** Store any JSON-serializable value. */
  set(name, value) {
    writeRaw(name, JSON.stringify(value));
  },

  /** Remove a stored value. */
  remove(name) {
    if (!storageAvailable) {
      memoryFallback.delete(name);
      return;
    }
    window.localStorage.removeItem(key(name));
  },

  isAvailable() {
    return storageAvailable;
  },
};

// ---- Domain-specific convenience wrappers ----

export const AppState = {
  getLastScene: () => Storage.get('lastScene', null),
  setLastScene: (id) => Storage.set('lastScene', id),

  getThemeOverride: () => Storage.get('themeOverride', null), // null = auto by time
  setThemeOverride: (theme) => Storage.set('themeOverride', theme),

  getAffirmation: () => Storage.get('affirmation', null), // { date, text }
  setAffirmation: (entry) => Storage.set('affirmation', entry),

  getSoundSettings: () =>
    Storage.get('soundSettings', { muted: false, active: null, volume: 0.5 }),
  setSoundSettings: (settings) => Storage.set('soundSettings', settings),

  getMood: () => Storage.get('mood', null),
  setMood: (mood) => Storage.set('mood', mood),

  getReducedMotionOverride: () => Storage.get('reducedMotionOverride', null),
  setReducedMotionOverride: (val) => Storage.set('reducedMotionOverride', val),
};
