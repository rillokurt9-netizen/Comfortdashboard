// ==========================================================================
// scenes.js — Scene definitions + SceneManager
//
// A "scene" is a small config object describing what the stage should look
// like: background gradient, avatar pose/held item, dialogue, and which
// particle decoration to run. SceneManager owns transitions between them.
//
// To add a new scene: push a new object into SCENES with a unique `id`.
// Nothing else needs to change — the manager picks it up automatically.
// ==========================================================================

import { pickRandom, prefersReducedMotion, sleep, vibrate } from './utils.js';

export const SCENES = [
  {
    id: 'tea-time',
    title: 'Tea Time',
    background: 'linear-gradient(180deg, #ffe3ec 0%, #fff5f7 100%)',
    avatarState: 'reach',
    heldItem: 'mug',
    particleKind: 'sparkles',
    speech:
      'Hey beautiful. I made you some warm chamomile tea for the cramps. Please take a sip and relax. 🍵',
    settleState: 'hold',
  },
  {
    id: 'rest-together',
    title: 'Rest Together',
    background: 'linear-gradient(180deg, #e6d6f0 0%, #f7eef2 100%)',
    avatarState: 'layDown',
    heldItem: 'none',
    particleKind: 'stars',
    speech:
      "Shhh... You've done enough today. Let's just lay here together and rest. I'm right here. 🛌💖",
    settleState: 'breathing',
    isRestScene: true,
  },
  {
    id: 'heating-pad',
    title: 'Heating Pad',
    background: 'linear-gradient(180deg, #ffe7c9 0%, #fff5f7 100%)',
    avatarState: 'reach',
    heldItem: 'heatingPad',
    particleKind: 'sparkles',
    speech: "Let's get that heating pad on your tummy. Cozy mode is officially activated. ✨",
    settleState: 'hold',
  },
  {
    id: 'sending-love',
    title: 'Sending Love',
    background: 'linear-gradient(180deg, #ffd7e6 0%, #fff5f7 100%)',
    avatarState: 'heart',
    heldItem: 'none',
    particleKind: 'hearts',
    speech: "You are so strong, but you don't have to be tough right now. I love you more than anything. ❤️",
    settleState: 'heart',
  },
];

export class SceneManager {
  /**
   * @param {object} deps
   * @param {HTMLElement} deps.stageEl
   * @param {import('./avatar.js').Avatar} deps.avatar
   * @param {import('./speech.js').SpeechBubble} deps.speechBubble
   * @param {import('./particles.js').ParticleField} deps.particles
   * @param {(id: string) => void} [deps.onSceneChange]
   */
  constructor({ stageEl, avatar, speechBubble, particles, onSceneChange }) {
    this.stageEl = stageEl;
    this.avatar = avatar;
    this.speechBubble = speechBubble;
    this.particles = particles;
    this.onSceneChange = onSceneChange;
    this.current = null;
    this.transitioning = false;
  }

  getSceneById(id) {
    return SCENES.find((s) => s.id === id) || null;
  }

  /** Picks and plays a random scene, never repeating the current one. */
  async playRandom() {
    const next = pickRandom(
      SCENES,
      this.current ? this.current.id : null
    );
    await this.playScene(next.id);
  }

  async playScene(id) {
    const scene = this.getSceneById(id);
    if (!scene || this.transitioning) return;
    this.transitioning = true;

    const duration = prefersReducedMotion() ? 0 : 400;

    if (this.current) {
      this.stageEl.classList.add('scene-fade-exit');
      // Force reflow before adding the "active" class so the transition fires.
      void this.stageEl.offsetWidth;
      this.stageEl.classList.add('scene-fade-exit-active');
      await sleep(duration);
      this.stageEl.classList.remove('scene-fade-exit', 'scene-fade-exit-active');
    }

    // Apply new scene visuals.
    this.stageEl.style.background = scene.background;
    this.avatar.setHeldItem(scene.heldItem);
    this.avatar.setState(scene.avatarState);
    this.particles.start(scene.particleKind);
    if (!prefersReducedMotion()) this.particles.burst(scene.particleKind, 6);

    this.stageEl.classList.add('scene-fade-enter');
    void this.stageEl.offsetWidth;
    this.stageEl.classList.add('scene-fade-enter-active');
    await sleep(duration);
    this.stageEl.classList.remove('scene-fade-enter', 'scene-fade-enter-active');

    await this.speechBubble.say(scene.speech);

    // Settle into the scene's resting pose (e.g. 'reach' finishes into 'hold').
    if (scene.settleState) this.avatar.setState(scene.settleState);

    if (scene.id === 'rest-together') vibrate(30);

    this.current = scene;
    this.transitioning = false;
    if (this.onSceneChange) this.onSceneChange(scene.id);
  }
}
