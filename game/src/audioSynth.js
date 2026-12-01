// audioSynth.js — Procedural WebAudio alpine soundscape & tactile SFX (zero external assets).

export function createAudioSynth() {
  let ctx = null;
  let muted = false;
  let windGain = null;
  let windFilter = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        ctx = new Ctor();
        setupWindBed();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function setupWindBed() {
    if (!ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.4;

    windGain = ctx.createGain();
    windGain.gain.value = 0.0;

    src.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    src.start();
  }

  function tone(freq, endFreq, duration, type = 'triangle', volume = 0.14) {
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (windGain && ctx) {
        windGain.gain.setTargetAtTime(muted ? 0 : 0.03, ctx.currentTime, 0.1);
      }
      return muted;
    },
    updateAmbience(squallIntensity) {
      if (!ctx || !windGain || !windFilter || muted) return;
      const targetGain = 0.015 + squallIntensity * 0.055;
      const targetFreq = 260 + squallIntensity * 460;
      windGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.2);
      windFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.25);
    },
    playChop(isStone = false) {
      if (isStone) tone(860, 420, 0.09, 'square', 0.08);
      else tone(210, 88, 0.11, 'triangle', 0.15);
    },
    playHit() {
      tone(175, 58, 0.14, 'sawtooth', 0.14);
    },
    playHurt() {
      tone(140, 48, 0.22, 'sawtooth', 0.18);
    },
    playPickup() {
      tone(520, 760, 0.12, 'triangle', 0.11);
    },
    playBuild() {
      tone(290, 440, 0.14, 'triangle', 0.14);
    },
    playFireIgnite() {
      tone(190, 340, 0.2, 'sine', 0.12);
    },
    playWolfHowl() {
      tone(320, 490, 0.35, 'sine', 0.09);
    },
    playStep() {
      tone(120, 75, 0.05, 'triangle', 0.04);
    },
    playDawnChord() {
      tone(330, 330, 0.45, 'triangle', 0.1);
      tone(495, 495, 0.55, 'sine', 0.09);
    },
  };
}
