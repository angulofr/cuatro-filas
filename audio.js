/* ==========================================================================
   audio.js — Pure Web Audio synthesized tabletop sound effects
   Zero external assets; unlocks cleanly on first user interaction.
   ========================================================================== */

(function (global) {
  'use strict';

  let ctx = null;
  let enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function noiseBuffer(audioCtx, duration) {
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
    }
    return buf;
  }

  function playDealTick() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.045);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600 + Math.random() * 500, now);
    filter.Q.value = 1.4;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(now);
  }

  function playFlip() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.09);
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.065);
    filter.Q.value = 1.1;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(now);
  }

  function playPlace() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    // Soft felt thump
    const osc = c.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
    const gOsc = c.createGain();
    gOsc.gain.setValueAtTime(0.13, now);
    gOsc.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gOsc).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.085);

    // Subtle snap
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, 0.04);
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    const gNoise = c.createGain();
    gNoise.gain.setValueAtTime(0.08, now);
    gNoise.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    src.connect(filter).connect(gNoise).connect(c.destination);
    src.start(now);
  }

  function playAssignSuit() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    [392, 523.25].forEach((freq, idx) => {
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.055 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.24);
      osc.connect(gain).connect(c.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  function playKingOut(count) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const base = count === 4 ? 130.8 : 196 - count * 14;
    [base, base * 0.75].forEach((freq, idx) => {
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + 0.34);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.11, now + idx * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain).connect(c.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + 0.4);
    });
  }

  function playWin() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.65);
    });
  }

  function playLose() {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const notes = [293.66, 261.63, 220, 174.61];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.14;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  global.SoundFX = {
    setEnabled(val) {
      enabled = Boolean(val);
    },
    isEnabled() {
      return enabled;
    },
    playDealTick,
    playFlip,
    playPlace,
    playAssignSuit,
    playKingOut,
    playWin,
    playLose,
  };
})(window);
