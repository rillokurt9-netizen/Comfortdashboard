// ==========================================================================
// app.js — Application entry point
// Wires together all modules and handles UI wiring, persistence, and theming.
// ==========================================================================

import { Avatar } from './avatar.js';
import { SpeechBubble } from './speech.js';
import { ParticleField } from './particles.js';
import { SceneManager } from './scenes.js';
import { soundEngine } from './sound.js';
import { AppState } from './storage.js';
import { LOVE_NOTES, AFFIRMATIONS } from './content.js';
import { pickRandom, partOfDay, todayKey, vibrate, prefersReducedMotion } from './utils.js';

// ---------------------------------------------------------------------------
// DOM references
// ---------------------------------------------------------------------------
const stageEl = document.getElementById('stage');
const avatarMount = document.getElementById('avatarMount');
const speechBubbleEl = document.getElementById('speechBubble');
const particleFieldEl = document.getElementById('particleField');
const ctaButton = document.getElementById('ctaButton');
const toastEl = document.getElementById('toast');

const moodChips = document.querySelectorAll('.mood-chip');
const hugButton = document.getElementById('hugButton');

const panels = {
  loveNotes: document.getElementById('loveNotesOverlay'),
  affirmation: document.getElementById('affirmationOverlay'),
  sounds: document.getElementById('soundsOverlay'),
  settings: document.getElementById('settingsOverlay'),
};

// ---------------------------------------------------------------------------
// Core module instances
// ---------------------------------------------------------------------------
const avatar = new Avatar(avatarMount);
const speechBubble = new SpeechBubble(speechBubbleEl);
const particles = new ParticleField(particleFieldEl);

const sceneManager = new SceneManager({
  stageEl,
  avatar,
  speechBubble,
  particles,
  onSceneChange: (id) => AppState.setLastScene(id),
});

// ---------------------------------------------------------------------------
// Theme (day/night) handling
// ---------------------------------------------------------------------------
function applyTheme() {
  const override = AppState.getThemeOverride();
  const theme = override || partOfDay();
  document.documentElement.dataset.theme = theme;
}

// Re-check the time-based theme periodically in case the app stays open
// across a boundary (e.g. left open from afternoon into evening).
applyTheme();
setInterval(applyTheme, 5 * 60 * 1000);

// ---------------------------------------------------------------------------
// Reduced motion
// ---------------------------------------------------------------------------
function applyMotionPreference() {
  const override = AppState.getReducedMotionOverride();
  const reduce = override !== null ? override : prefersReducedMotion();
  document.body.classList.toggle('motion-reduced', reduce);
  if (reduce) {
    particles.stop();
  }
  const motionSwitch = document.getElementById('motionSwitch');
  if (motionSwitch) motionSwitch.setAttribute('aria-checked', String(reduce));
}
applyMotionPreference();

// ---------------------------------------------------------------------------
// Toast helper
// ---------------------------------------------------------------------------
let toastTimer = null;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
}

// ---------------------------------------------------------------------------
// Panel open/close
// ---------------------------------------------------------------------------
function openPanel(panel) {
  panel.hidden = false;
  const firstFocusable = panel.querySelector('button, select, [tabindex]');
  if (firstFocusable) firstFocusable.focus();
}

function closePanel(panel) {
  panel.hidden = true;
}

document.querySelectorAll('[data-close-panel]').forEach((btn) => {
  btn.addEventListener('click', () => closePanel(btn.closest('.panel-overlay')));
});

Object.values(panels).forEach((overlay) => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePanel(overlay);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) closePanel(overlay);
  });
});

// ---------------------------------------------------------------------------
// CTA: play a random comfort scene
// ---------------------------------------------------------------------------
ctaButton.addEventListener('click', () => {
  sceneManager.playRandom();
});

// ---------------------------------------------------------------------------
// Mood buttons
// ---------------------------------------------------------------------------
moodChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const mood = chip.dataset.mood;
    moodChips.forEach((c) => {
      c.classList.toggle('is-selected', c === chip);
      c.setAttribute('aria-pressed', String(c === chip));
    });
    AppState.setMood(mood);
    document.documentElement.dataset.mood = mood;

    if (mood === 'better') {
      avatar.gesture('smile', 1600);
      particles.burst('sparkles', 10);
      showToast("I'm so glad. Keep that feeling close. 🌷");
    } else if (mood === 'hug') {
      triggerHug();
    } else if (mood === 'hurts') {
      sceneManager.playScene('heating-pad');
      showToast("Let's get you comfortable.");
    }
  });
});

// ---------------------------------------------------------------------------
// Hug mode
// ---------------------------------------------------------------------------
function triggerHug() {
  avatar.setState('hug');
  stageEl.classList.add('is-hugging');
  particles.burst('hearts', 12);
  speechBubble.say("Come here. I've got you. 🤍");
  vibrate([30, 60, 30]);
  setTimeout(() => {
    stageEl.classList.remove('is-hugging');
    avatar.setState('idle');
  }, 2200);
}
hugButton.addEventListener('click', triggerHug);

// ---------------------------------------------------------------------------
// Love notes panel
// ---------------------------------------------------------------------------
const loveNoteText = document.getElementById('loveNoteText');
let lastNoteIndex = -1;

function showRandomLoveNote() {
  let idx;
  do {
    idx = Math.floor(Math.random() * LOVE_NOTES.length);
  } while (idx === lastNoteIndex && LOVE_NOTES.length > 1);
  lastNoteIndex = idx;
  loveNoteText.textContent = LOVE_NOTES[idx];
}

document.getElementById('openLoveNotes').addEventListener('click', () => {
  showRandomLoveNote();
  openPanel(panels.loveNotes);
});
document.getElementById('anotherNoteButton').addEventListener('click', showRandomLoveNote);

// ---------------------------------------------------------------------------
// Daily affirmation (persists once per day)
// ---------------------------------------------------------------------------
function getTodayAffirmation() {
  const stored = AppState.getAffirmation();
  const today = todayKey();
  if (stored && stored.date === today) return stored.text;
  const text = pickRandom(AFFIRMATIONS);
  AppState.setAffirmation({ date: today, text });
  return text;
}

document.getElementById('openAffirmation').addEventListener('click', () => {
  document.getElementById('affirmationText').textContent = getTodayAffirmation();
  openPanel(panels.affirmation);
});

// ---------------------------------------------------------------------------
// Ambient sounds panel
// ---------------------------------------------------------------------------
const soundTiles = document.querySelectorAll('.sound-tile');
const muteSwitch = document.getElementById('muteSwitch');

function refreshSoundUI() {
  const active = soundEngine.getActive();
  soundTiles.forEach((tile) => {
    tile.classList.toggle('is-active', tile.dataset.sound === active);
  });
  muteSwitch.setAttribute('aria-checked', String(soundEngine.isMuted()));
}

soundTiles.forEach((tile) => {
  tile.addEventListener('click', () => {
    soundEngine.toggle(tile.dataset.sound);
    refreshSoundUI();
  });
});

muteSwitch.addEventListener('click', () => {
  const nextMuted = muteSwitch.getAttribute('aria-checked') !== 'true';
  soundEngine.setMuted(nextMuted);
  refreshSoundUI();
});

document.getElementById('openSounds').addEventListener('click', () => {
  refreshSoundUI();
  openPanel(panels.sounds);
});

// ---------------------------------------------------------------------------
// Settings panel
// ---------------------------------------------------------------------------
const themeSelect = document.getElementById('themeSelect');
const motionSwitch = document.getElementById('motionSwitch');

themeSelect.value = AppState.getThemeOverride() || 'auto';
themeSelect.addEventListener('change', () => {
  const value = themeSelect.value;
  AppState.setThemeOverride(value === 'auto' ? null : value);
  applyTheme();
});

motionSwitch.addEventListener('click', () => {
  const current = AppState.getReducedMotionOverride();
  const currentEffective = current !== null ? current : prefersReducedMotion();
  const next = !currentEffective;
  AppState.setReducedMotionOverride(next);
  applyMotionPreference();
});

document.getElementById('openSettings').addEventListener('click', () => openPanel(panels.settings));

// ---------------------------------------------------------------------------
// Startup sequence
// ---------------------------------------------------------------------------
async function init() {
  // Restore mood indicator, if any.
  const mood = AppState.getMood();
  if (mood) {
    document.documentElement.dataset.mood = mood;
    moodChips.forEach((c) => {
      c.classList.toggle('is-selected', c.dataset.mood === mood);
      c.setAttribute('aria-pressed', String(c.dataset.mood === mood));
    });
  }

  particles.start('sparkles');

  // Resume the last scene if one was in progress, otherwise greet idly.
  const lastSceneId = AppState.getLastScene();
  if (lastSceneId && sceneManager.getSceneById(lastSceneId)) {
    await sceneManager.playScene(lastSceneId);
  } else {
    avatar.setState('idle');
    await speechBubble.say("Hi love, I'm here with you. Tap below whenever you're ready. 💗");
  }
}

init();

// ---------------------------------------------------------------------------
// Service worker registration (PWA installability + offline support)
// ---------------------------------------------------------------------------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch(() => {
      // Registration can fail (e.g. file:// protocol) — app still works fully.
    });
  });
}
