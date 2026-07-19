// ==========================================================================
// avatar.js — Mini-Me avatar
//
// The avatar is built entirely from inline SVG + CSS (per the brief: no
// image assets). It exposes a small state machine so scenes can drive its
// pose/animation without knowing anything about SVG internals.
//
// To swap in illustrated sprite assets later:
//   1. Replace the contents of `Avatar._buildSVG()` with an <image> or
//      <picture> element pointing at assets/images/mini-me-<state>.png
//   2. Keep the same `data-state` attribute on the root .avatar element —
//      scenes.js and animations.css both key off it, so nothing else needs
//      to change.
// ==========================================================================

const VALID_STATES = [
  'idle',
  'blink',
  'smile',
  'walk',
  'reach',
  'layDown',
  'hold',
  'heart',
  'breathing',
  'hug',
  'wave',
];

const HELD_ITEMS = {
  none: '',
  mug: `
    <g class="avatar-held-item" transform="translate(148,150)">
      <rect x="0" y="0" width="26" height="22" rx="6" fill="#ffffff" stroke="#f0c9d3" stroke-width="2"/>
      <path d="M26 6 Q38 6 38 16 Q38 24 26 22" fill="none" stroke="#f0c9d3" stroke-width="3"/>
      <g class="steam-wisp" opacity="0.7">
        <path d="M8 -4 Q4 -12 10 -18" stroke="#e9e3e6" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>
      <g class="steam-wisp" opacity="0.7">
        <path d="M16 -4 Q20 -12 14 -18" stroke="#e9e3e6" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>
      <g class="steam-wisp" opacity="0.6">
        <path d="M12 -2 Q10 -14 16 -20" stroke="#e9e3e6" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      </g>
    </g>`,
  heatingPad: `
    <g class="avatar-held-item heating-pad" transform="translate(126,158)">
      <rect x="0" y="0" width="70" height="34" rx="16" fill="#f6c78b"/>
      <rect x="8" y="8" width="54" height="18" rx="9" fill="#fbe0b3" opacity="0.7"/>
    </g>`,
};

export class Avatar {
  /**
   * @param {HTMLElement} mountEl — element to render the avatar into
   */
  constructor(mountEl) {
    this.mountEl = mountEl;
    this.state = 'idle';
    this.heldItem = 'none';
    this.root = null;
    this._render();
  }

  _render() {
    this.mountEl.innerHTML = this._buildSVG();
    this.root = this.mountEl.querySelector('.avatar');
  }

  _buildSVG() {
    return `
      <div class="avatar" data-state="${this.state}" role="img" aria-label="Mini-Me, your comfort companion">
        <svg class="avatar-svg" viewBox="0 0 300 300">
          <defs>
            <radialGradient id="bodyGradient" cx="45%" cy="35%" r="70%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="100%" stop-color="#ffd7e6"/>
            </radialGradient>
          </defs>

          <!-- Heart emissions (heart state only) -->
          <g class="avatar-heart-emit" aria-hidden="true">
            <text x="215" y="70" font-size="26">💗</text>
            <text x="70" y="90" font-size="20">💕</text>
          </g>

          <!-- Legs -->
          <g class="avatar-legs">
            <ellipse cx="128" cy="248" rx="20" ry="14" fill="#ff85a2"/>
            <ellipse cx="172" cy="248" rx="20" ry="14" fill="#ff85a2"/>
          </g>

          <!-- Left arm -->
          <g class="avatar-arm avatar-arm--left">
            <ellipse cx="88" cy="170" rx="18" ry="34" fill="url(#bodyGradient)" stroke="#ffd7e6" stroke-width="2"/>
          </g>

          <!-- Body -->
          <g class="avatar-body">
            <ellipse cx="150" cy="170" rx="80" ry="86" fill="url(#bodyGradient)" stroke="#ffd7e6" stroke-width="3"/>
          </g>

          <!-- Right arm -->
          <g class="avatar-arm avatar-arm--right">
            <ellipse cx="212" cy="170" rx="18" ry="34" fill="url(#bodyGradient)" stroke="#ffd7e6" stroke-width="2"/>
          </g>

          <!-- Held item slot -->
          <g class="avatar-held-item-slot">${HELD_ITEMS[this.heldItem] || ''}</g>

          <!-- Ears -->
          <ellipse cx="104" cy="96" rx="18" ry="22" fill="#ffd7e6"/>
          <ellipse cx="196" cy="96" rx="18" ry="22" fill="#ffd7e6"/>

          <!-- Face -->
          <ellipse cx="150" cy="150" rx="62" ry="58" fill="url(#bodyGradient)"/>

          <!-- Cheeks -->
          <ellipse cx="118" cy="164" rx="10" ry="7" fill="#ffb3c6" opacity="0.7"/>
          <ellipse cx="182" cy="164" rx="10" ry="7" fill="#ffb3c6" opacity="0.7"/>

          <!-- Eyes -->
          <ellipse class="avatar-eye" cx="130" cy="145" rx="7" ry="9" fill="#2d2d2d"/>
          <ellipse class="avatar-eye" cx="170" cy="145" rx="7" ry="9" fill="#2d2d2d" style="animation-delay:0.08s"/>

          <!-- Mouth -->
          <path class="avatar-mouth" d="M136 168 Q150 176 164 168" stroke="#2d2d2d" stroke-width="3" fill="none" stroke-linecap="round"/>
        </svg>
      </div>
    `;
  }

  /** Sets the avatar's animation/pose state. */
  setState(state) {
    if (!VALID_STATES.includes(state)) return;
    this.state = state;
    if (!this.root) return;
    this.root.dataset.state = state;

    // Smile is a mouth-shape change layered on top of whatever pose is active.
    const mouth = this.root.querySelector('.avatar-mouth');
    if (mouth) {
      mouth.setAttribute(
        'd',
        state === 'smile' || state === 'heart' || state === 'hug'
          ? 'M132 166 Q150 186 168 166'
          : 'M136 168 Q150 176 164 168'
      );
    }

    // Lay down: rotate the whole figure onto its side, feet tucked.
    if (state === 'layDown' || state === 'breathing') {
      this.root.style.transform = 'rotate(90deg) translate(10px, -10px) scale(0.9)';
    } else {
      this.root.style.transform = '';
    }
  }

  /** Puts an item in the avatar's hand ('none' | 'mug' | 'heatingPad'). */
  setHeldItem(item) {
    if (!(item in HELD_ITEMS)) item = 'none';
    this.heldItem = item;
    if (!this.root) return;
    const slot = this.root.querySelector('.avatar-held-item-slot');
    if (slot) slot.innerHTML = HELD_ITEMS[item] || '';
  }

  /** Convenience: play a brief one-off gesture, then return to idle. */
  async gesture(state, holdMs = 1400) {
    this.setState(state);
    return new Promise((resolve) => {
      setTimeout(() => {
        this.setState('idle');
        resolve();
      }, holdMs);
    });
  }
}
