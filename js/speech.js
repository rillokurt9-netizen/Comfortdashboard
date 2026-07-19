// ==========================================================================
// speech.js — Speech bubble controller
// Handles showing scene dialogue with a gentle entrance animation and a
// soft typewriter reveal. Announces content to screen readers via aria-live.
// ==========================================================================

import { prefersReducedMotion, sleep } from './utils.js';

export class SpeechBubble {
  /** @param {HTMLElement} el — the .speech-bubble element */
  constructor(el) {
    this.el = el;
    this.el.setAttribute('role', 'status');
    this.el.setAttribute('aria-live', 'polite');
    this._token = 0; // guards against overlapping calls
  }

  /** Displays a line of dialogue, typed out character by character. */
  async say(text) {
    const myToken = ++this._token;
    this.el.classList.remove('is-entering');
    // Force reflow so the entrance animation can replay.
    void this.el.offsetWidth;
    this.el.classList.add('is-entering');

    if (prefersReducedMotion()) {
      this.el.textContent = text;
      return;
    }

    this.el.textContent = '';

    for (const char of text) {
      if (myToken !== this._token) return; // superseded by a newer message
      this.el.textContent += char;
      // Type fast for normal chars, pause slightly longer on punctuation.
      const delay = /[.,!?]/.test(char) ? 90 : 18;
      await sleep(delay);
    }
  }

  clear() {
    this.el.textContent = '';
  }
}
