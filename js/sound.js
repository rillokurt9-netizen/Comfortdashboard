// ==========================================================================
// sound.js — Ambient sound engine
//
// Sounds are synthesized entirely with the Web Audio API rather than loaded
// from files. This keeps the app fully self-contained (no missing asset
// files) and each ambience is generated at runtime: rain, piano, fireplace,
// ocean. Swap in real recordings later by loading buffers into `play()`
// (see assets/sounds/README in this file's comments).
// ==========================================================================

import { AppState } from './storage.js';

const AMBIENCES = ['rain', 'piano', 'fireplace', 'ocean'];

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.nodes = []; // active nodes for the current ambience, torn down on stop
    this.current = null;
    this.settings = AppState.getSoundSettings();
    this._pianoTimer = null;
  }

  /** Lazily creates the AudioContext (must happen after a user gesture). */
  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return; // Web Audio unsupported — fail silently.
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.volume;
    this.masterGain.connect(this.ctx.destination);
  }

  isMuted() {
    return this.settings.muted;
  }

  setMuted(muted) {
    this.settings.muted = muted;
    AppState.setSoundSettings(this.settings);
    if (this.masterGain) {
      this.masterGain.gain.linearRampToValueAtTime(
        muted ? 0 : this.settings.volume,
        this.ctx.currentTime + 0.3
      );
    }
  }

  setVolume(volume) {
    this.settings.volume = volume;
    AppState.setSoundSettings(this.settings);
    if (this.masterGain && !this.settings.muted) {
      this.masterGain.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 0.1);
    }
  }

  getActive() {
    return this.current;
  }

  /** Creates a buffer of white noise, `seconds` long, looped. */
  _makeNoiseBuffer(seconds = 2) {
    const bufferSize = this.ctx.sampleRate * seconds;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _teardown() {
    this.nodes.forEach((node) => {
      try {
        if (node.stop) node.stop();
        node.disconnect();
      } catch (_) {
        /* already stopped */
      }
    });
    this.nodes = [];
    if (this._pianoTimer) {
      clearInterval(this._pianoTimer);
      this._pianoTimer = null;
    }
  }

  toggle(name) {
    if (this.current === name) {
      this.stop();
      return null;
    }
    this.play(name);
    return name;
  }

  stop() {
    this._teardown();
    this.current = null;
    this.settings.active = null;
    AppState.setSoundSettings(this.settings);
  }

  play(name) {
    if (!AMBIENCES.includes(name)) return;
    this._ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    this._teardown();
    this.current = name;
    this.settings.active = name;
    AppState.setSoundSettings(this.settings);

    switch (name) {
      case 'rain':
        this._playRain();
        break;
      case 'ocean':
        this._playOcean();
        break;
      case 'fireplace':
        this._playFireplace();
        break;
      case 'piano':
        this._playPiano();
        break;
    }
  }

  _playRain() {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._makeNoiseBuffer(3);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.5;

    noise.connect(filter).connect(gain).connect(this.masterGain);
    noise.start();
    this.nodes.push(noise, filter, gain);
  }

  _playOcean() {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._makeNoiseBuffer(4);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.4;

    // Slow LFO on gain to emulate waves washing in and out.
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.12;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.25;
    lfo.connect(lfoGain).connect(gain.gain);
    lfo.start();

    noise.connect(filter).connect(gain).connect(this.masterGain);
    noise.start();
    this.nodes.push(noise, filter, gain, lfo, lfoGain);
  }

  _playFireplace() {
    const noise = this.ctx.createBufferSource();
    noise.buffer = this._makeNoiseBuffer(3);
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 300;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.3;

    // Random crackle pops layered on top.
    const crackleGain = this.ctx.createGain();
    crackleGain.gain.value = 0.0001;
    crackleGain.connect(this.masterGain);

    const crackleTimer = setInterval(() => {
      if (!this.ctx) return;
      const pop = this.ctx.createOscillator();
      pop.type = 'square';
      pop.frequency.value = 80 + Math.random() * 200;
      const popGain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      popGain.gain.setValueAtTime(0.15 * Math.random(), now);
      popGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
      pop.connect(popGain).connect(this.masterGain);
      pop.start(now);
      pop.stop(now + 0.1);
    }, 350);

    noise.connect(filter).connect(gain).connect(this.masterGain);
    noise.start();
    this.nodes.push(noise, filter, gain, crackleGain);
    this._pianoTimer = crackleTimer; // reuse the generic timer slot
  }

  _playPiano() {
    // Gentle looping arpeggio in a warm major-7th voicing.
    const notes = [261.63, 329.63, 392.0, 493.88]; // C4, E4, G4, B4
    let step = 0;
    const playNote = () => {
      if (!this.ctx) return;
      const freq = notes[step % notes.length];
      step += 1;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
      osc.connect(gain).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.7);
    };
    playNote();
    this._pianoTimer = setInterval(playNote, 1400);
  }
}

export const soundEngine = new SoundEngine();
