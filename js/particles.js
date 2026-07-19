// ==========================================================================
// particles.js — Floating background decorations (hearts, stars, petals, sparkles)
// Respects prefers-reduced-motion by not spawning anything at all.
// ==========================================================================

import { prefersReducedMotion, randomInt } from './utils.js';

const GLYPHS = {
  hearts: ['💗', '💕', '💖'],
  stars: ['✨', '⭐'],
  petals: ['🌸', '🌷'],
  sparkles: ['✨', '·'],
};

export class ParticleField {
  /** @param {HTMLElement} container */
  constructor(container) {
    this.container = container;
    this.timer = null;
    this.kind = 'hearts';
    this.active = false;
  }

  setKind(kind) {
    if (GLYPHS[kind]) this.kind = kind;
  }

  start(kind = this.kind) {
    this.setKind(kind);
    if (this.active) return;
    if (prefersReducedMotion()) return; // Respect motion preference: no particles.
    this.active = true;
    this.timer = setInterval(() => this._spawn(), 900);
  }

  stop() {
    this.active = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  burst(kind = this.kind, count = 8) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < count; i++) {
      setTimeout(() => this._spawn(kind), i * 60);
    }
  }

  _spawn(kind = this.kind) {
    if (!this.container) return;
    const glyphs = GLYPHS[kind] || GLYPHS.hearts;
    const el = document.createElement('span');
    el.className = 'particle';
    el.textContent = glyphs[randomInt(glyphs.length)];
    el.setAttribute('aria-hidden', 'true');
    const startX = randomInt(100);
    const drift = randomInt(60) - 30;
    const duration = 3 + Math.random() * 2.5;

    el.style.position = 'absolute';
    el.style.left = `${startX}%`;
    el.style.bottom = '-10%';
    el.style.fontSize = `${14 + randomInt(14)}px`;
    el.style.setProperty('--drift', `${drift}px`);
    el.style.animationDuration = `${duration}s`;

    this.container.appendChild(el);
    setTimeout(() => el.remove(), duration * 1000 + 100);
  }
}
