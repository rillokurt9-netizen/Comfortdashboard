// ==========================================================================
// utils.js — Small shared helpers
// ==========================================================================

/** Returns true if the user has requested reduced motion at the OS level. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Picks a random integer in [0, max). */
export function randomInt(max) {
  return Math.floor(Math.random() * max);
}

/** Picks a random item from an array, excluding an optional previous value. */
export function pickRandom(list, exclude = null) {
  if (list.length === 0) return null;
  if (list.length === 1) return list[0];
  let choice;
  do {
    choice = list[randomInt(list.length)];
  } while (choice === exclude);
  return choice;
}

/** Clamp a number between min and max. */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/** Debounce a function by the given delay (ms). */
export function debounce(fn, delay = 200) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/** Returns 'morning' | 'afternoon' | 'evening' | 'night' from an hour (0-23). */
export function partOfDay(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

/** Formats today's date as a stable string key, e.g. "2026-07-19". */
export function todayKey() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Triggers a short device vibration if the Vibration API is available. */
export function vibrate(pattern = 40) {
  if ('vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (_) {
      /* silently ignore unsupported/blocked vibration */
    }
  }
}

/** Waits for a CSS animation/transition-free tick (used before class swaps). */
export function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** Simple sleep helper. */
export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
