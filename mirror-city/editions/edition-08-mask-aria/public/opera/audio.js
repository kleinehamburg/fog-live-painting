import { createRng, hashString } from '../../../../shared/deterministic.js';

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25 };
const FORMANT = {
  a: [800, 1150, 2900],
  e: [500, 1700, 2500],
  i: [300, 2200, 3000],
  o: [500, 900, 2600],
  u: [350, 800, 2400]
};
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function buildAriaPhrase(seed, { tempo = 92 } = {}) {
  const key = Number(seed) >>> 0;
  const rng = createRng(hashString(`aria:${key}`));
  const baseTempo = clamp(Math.round(tempo + rng.int(-3, 5)), 76, 116);
  const beat = 60 / baseTempo;
  const notes = [];
  let cursor = 0;

  const add = (noteName, beats, options = {}) => {
    const frequency = NOTE[noteName];
    notes.push({
      note: noteName,
      frequency,
      start: cursor * beat,
      duration: beats * beat * (options.gate ?? 0.92),
      beats,
      velocity: options.velocity ?? (0.52 + rng.next() * 0.18),
      vowel: options.vowel || rng.pick(['a', 'e', 'i', 'o', 'u']),
      vibrato: options.vibrato ?? (14 + rng.next() * 20),
      portamento: options.portamento ?? (0.025 + rng.next() * 0.035)
    });
    cursor += beats;
  };

  const scale = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  const scaleVowels = ['a', 'e', 'i', 'o', 'a', 'e', 'o', 'a'];
  scale.forEach((name, index) => add(name, index === 0 ? 0.65 : 0.5, {
    vowel: scaleVowels[index],
    velocity: 0.5 + index * 0.026,
    vibrato: index > 4 ? 24 : 13,
    portamento: index === 0 ? 0.02 : 0.04
  }));

  // Sustained high C above the climb, followed by rapid coloratura runs.
  add('C5', 1.55, { vowel: 'a', velocity: 0.82, vibrato: 34, portamento: 0.03, gate: 0.96 });

  const runs = [
    ['C5', 'B4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'A4', 'B4'],
    ['A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'A4', 'B4', 'C5', 'B4', 'C5'],
    ['G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'A4', 'B4', 'C5', 'C5']
  ];
  const run = runs[rng.int(0, runs.length - 1)];
  // Fast coloratura: short notes, shifting vowels and close portamento.
  run.forEach((name, index) => add(name, index === run.length - 1 ? 0.68 : 0.27, {
    vowel: index % 2 ? 'e' : 'i',
    velocity: 0.62 + rng.next() * 0.14,
    vibrato: 10 + rng.next() * 16,
    portamento: 0.018,
    gate: 0.86
  }));

  ['B4', 'A4', 'G4', 'A4', 'B4'].forEach((name, index) => add(name, index === 4 ? 0.55 : 0.24, {
    vowel: index % 2 ? 'o' : 'e',
    velocity: 0.66,
    vibrato: 14,
    portamento: 0.024,
    gate: 0.84
  }));

  const descent = ['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'];
  const descentVowels = ['a', 'o', 'a', 'e', 'o', 'a', 'o', 'u'];
  descent.forEach((name, index) => add(name, index === 0 ? 0.8 : 0.46, {
    vowel: descentVowels[index],
    velocity: 0.7 - index * 0.02,
    vibrato: index < 3 ? 28 : 16,
    portamento: 0.04,
    gate: 0.93
  }));

  const finals = ['A4', 'C5', 'G4'];
  add(finals[rng.int(0, finals.length - 1)], 2.1, { vowel: 'a', velocity: 0.86, vibrato: 38, portamento: 0.055, gate: 0.97 });
  notes.forEach((note) => { note.end = note.start + note.duration; });

  return { notes, totalDuration: cursor * beat, tempo: baseTempo, beat, seed: key };
}

function createImpulse(context, seconds = 2.2, decay = 2.8) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  const rng = createRng(1808);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (rng.next() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}

function createNoiseBuffer(context, seconds = 2.4) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = createRng(8088);
  for (let i = 0; i < length; i += 1) data[i] = rng.next() * 2 - 1;
  return buffer;
}

export function createAriaEngine({
  AudioContextClass = (typeof window !== 'undefined'
    ? window.AudioContext || window.webkitAudioContext
    : globalThis.AudioContext || globalThis.webkitAudioContext) || null
} = {}) {
  let ctx = null;
  let master = null;
  let voiceBus = null;
  let dryGain = null;
  let wetGain = null;
  let convolver = null;
  let compressor = null;
  let enabled = false;
  let curtainMode = false;
  let currentSeed = 82041;
  let currentTempo = 92;
  let currentNotes = [];
  let phraseStartCtx = 0;
  let sources = [];
  let timers = [];
  let curtainLevel = 0;
  let lastCurtainDuration = 4200;
  let viewActive = true;

  function trackSource(node) {
    sources.push(node);
    try { node.addEventListener('ended', () => { sources = sources.filter((item) => item !== node); }); } catch {}
  }

  function clearSources() {
    timers.forEach((timer) => clearTimeout(timer));
    timers = [];
    if (ctx) {
      const stopAt = ctx.currentTime + 0.04;
      sources.forEach((source) => { try { source.stop(stopAt); } catch {} });
    }
    sources = [];
    currentNotes = [];
    phraseStartCtx = 0;
  }

  function ensureContext() {
    if (ctx) return ctx;
    if (!AudioContextClass) throw new Error('WEB_AUDIO_UNAVAILABLE');
    ctx = new AudioContextClass();
    master = ctx.createGain();
    master.gain.value = 0;
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 22;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.24;
    voiceBus = ctx.createGain();
    voiceBus.gain.value = 1;
    dryGain = ctx.createGain();
    dryGain.gain.value = 0.82;
    wetGain = ctx.createGain();
    wetGain.gain.value = 0.22;
    convolver = ctx.createConvolver();
    convolver.buffer = createImpulse(ctx, 2.2, 2.8);
    voiceBus.connect(dryGain);
    dryGain.connect(master);
    voiceBus.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(master);
    master.connect(compressor);
    compressor.connect(ctx.destination);
    return ctx;
  }

  function fadeMasterTo(value, now, constant = 0.06) {
    if (!master || !ctx) return;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(value, now, constant);
  }

  function scheduleNote(note, index, phrase, startAt) {
    const t0 = startAt + note.start;
    const t1 = t0 + note.duration;
    const release = 0.11;
    const attack = note.duration < 0.22 ? 0.035 : 0.075;
    const holdEnd = Math.max(t0 + attack + 0.006, t1 - 0.022);
    const tEnd = holdEnd + release;
    const peak = Math.max(0.001, note.velocity * 0.42);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc2.detune.value = 4;
    const previous = index > 0 ? phrase.notes[index - 1].frequency : note.frequency;
    for (const osc of [osc1, osc2]) {
      if (index > 0 && note.portamento > 0.004) {
        osc.frequency.setValueAtTime(previous, t0);
        osc.frequency.exponentialRampToValueAtTime(note.frequency, t0 + note.portamento);
      } else {
        osc.frequency.setValueAtTime(note.frequency, t0);
      }
    }

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 5.2 + (index % 4) * 0.28;
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0, t0);
    lfoGain.gain.linearRampToValueAtTime(note.vibrato, t0 + Math.min(0.42, note.duration * 0.62));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.detune);
    lfoGain.connect(osc2.detune);

    const mix = ctx.createGain();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.56;
    g2.gain.value = 0.34;
    osc1.connect(g1); g1.connect(mix);
    osc2.connect(g2); g2.connect(mix);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 95;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 3900;
    mix.connect(highpass);
    highpass.connect(lowpass);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    env.gain.setValueAtTime(peak, holdEnd);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);
    env.connect(voiceBus);

    const body = ctx.createGain();
    body.gain.value = 0.16;
    lowpass.connect(body);
    body.connect(env);
    const formants = FORMANT[note.vowel] || FORMANT.a;
    const levels = [0.95, 0.6, 0.3];
    const qs = [5.5, 7.5, 9];
    formants.forEach((frequency, formantIndex) => {
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = frequency;
      bandpass.Q.value = qs[formantIndex];
      const gain = ctx.createGain();
      gain.gain.value = levels[formantIndex];
      lowpass.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(env);
    });

    osc1.start(t0); osc2.start(t0); lfo.start(t0);
    osc1.stop(tEnd + 0.03); osc2.stop(tEnd + 0.03); lfo.stop(tEnd + 0.03);
    [osc1, osc2, lfo].forEach(trackSource);
  }

  function scheduleBreath(startAt) {
    const buffer = createNoiseBuffer(ctx, 0.7);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(0.022, startAt + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.6);
    source.connect(filter); filter.connect(gain); gain.connect(voiceBus);
    source.start(startAt); source.stop(startAt + 0.7);
    trackSource(source);
  }

  function scheduleCurtainAudio(durationMs) {
    const now = ctx.currentTime;
    const startAt = now + 0.06;
    const duration = Math.max(1.3, durationMs / 1000);
    fadeMasterTo(0.3, now, 0.05);

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, startAt);
    padGain.gain.linearRampToValueAtTime(0.16, startAt + 0.42);
    padGain.gain.setValueAtTime(0.16, startAt + duration * 0.62);
    padGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration * 0.94);
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 1350;
    padFilter.connect(padGain);
    padGain.connect(voiceBus);
    [130.81, 196.00, 261.63, 329.63].forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      osc.type = index % 2 ? 'sine' : 'triangle';
      osc.frequency.value = frequency;
      const g = ctx.createGain();
      g.gain.value = index === 0 ? 0.16 : 0.11;
      osc.connect(g); g.connect(padFilter);
      osc.start(startAt); osc.stop(startAt + duration * 0.96);
      trackSource(osc);
    });

    [261.63, 329.63, 392.00, 523.25].forEach((frequency, index) => {
      const noteStart = startAt + 0.35 + index * 0.21;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, noteStart);
      g.gain.linearRampToValueAtTime(0.055, noteStart + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.36);
      osc.connect(g); g.connect(voiceBus);
      osc.start(noteStart); osc.stop(noteStart + 0.4);
      trackSource(osc);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, Math.max(1.2, duration * 0.8));
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1550;
    noiseFilter.Q.value = 0.7;
    const noiseGain = ctx.createGain();
    const applauseStart = startAt + duration * 0.34;
    noiseGain.gain.setValueAtTime(0.0001, applauseStart);
    noiseGain.gain.linearRampToValueAtTime(0.07, applauseStart + 0.55);
    noiseGain.gain.setValueAtTime(0.07, startAt + duration * 0.68);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration * 0.95);
    noise.connect(noiseFilter); noiseFilter.connect(noiseGain); noiseGain.connect(voiceBus);
    noise.start(applauseStart); noise.stop(startAt + duration * 0.96);
    trackSource(noise);
    curtainLevel = 0.55;
  }

  function startAriaLoop(offset = 0) {
    if (!enabled || curtainMode) return;
    ensureContext();
    if (viewActive && ctx.state === 'suspended') ctx.resume().catch(() => {});
    clearSources();
    const now = ctx.currentTime;
    const startAt = now + 0.1;
    const phrase = buildAriaPhrase((currentSeed + offset) >>> 0, { tempo: currentTempo });
    currentNotes = phrase.notes;
    phraseStartCtx = startAt;
    fadeMasterTo(0.34, now, 0.06);
    phrase.notes.forEach((note, index) => scheduleNote(note, index, phrase, startAt));
    scheduleBreath(startAt);
    const loopTimer = setTimeout(() => {
      if (enabled && !curtainMode && viewActive) startAriaLoop(offset + 1);
    }, (phrase.totalDuration + 0.7) * 1000);
    timers.push(loopTimer);
  }

  async function enable() {
    if (enabled) return;
    ensureContext();
    if (viewActive && ctx.state === 'suspended') await ctx.resume();
    enabled = true;
    if (curtainMode) {
      clearSources();
      scheduleCurtainAudio(lastCurtainDuration);
    } else {
      startAriaLoop(0);
    }
  }

  function disable() {
    enabled = false;
    curtainLevel = 0;
    if (ctx) {
      const now = ctx.currentTime;
      fadeMasterTo(0, now, 0.03);
      timers.forEach((timer) => clearTimeout(timer));
      timers = [];
      const stopAt = now + 0.12;
      sources.forEach((source) => { try { source.stop(stopAt); } catch {} });
      sources = [];
      currentNotes = [];
      phraseStartCtx = 0;
    }
  }

  async function toggle() {
    if (enabled) {
      disable();
      return false;
    }
    await enable();
    return true;
  }

  function startCurtainCall({ durationMs = 4200 } = {}) {
    curtainMode = true;
    lastCurtainDuration = durationMs;
    curtainLevel = 0;
    if (!enabled) return;
    ensureContext();
    clearSources();
    scheduleCurtainAudio(durationMs);
  }

  function finishCurtainCall(seed, tempo) {
    currentSeed = Number(seed) >>> 0;
    currentTempo = tempo;
    curtainMode = false;
    curtainLevel = 0;
    if (!enabled || !viewActive) return;
    ensureContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    startAriaLoop(0);
  }

  function updateScene(seed, tempo) {
    currentSeed = Number(seed) >>> 0;
    currentTempo = tempo;
    if (enabled && !curtainMode && viewActive) startAriaLoop(0);
  }

  function setViewActive(active) {
    const next = Boolean(active);
    if (next === viewActive) return;
    viewActive = next;
    if (!ctx) return;
    if (!viewActive) {
      if (ctx.state === 'running') ctx.suspend().catch(() => {});
      return;
    }
    if (enabled && !curtainMode) {
      startAriaLoop(0);
      return;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function getLevel() {
    if (!enabled || !ctx) return 0;
    if (curtainMode) return curtainLevel;
    if (!currentNotes.length) return 0;
    const t = ctx.currentTime - phraseStartCtx;
    const note = currentNotes.find((item) => t >= item.start && t <= item.start + item.duration);
    if (!note) return 0.08;
    const progress = clamp((t - note.start) / note.duration, 0, 1);
    return 0.22 + 0.78 * Math.sin(Math.PI * progress) * clamp(note.velocity + 0.2, 0.35, 1);
  }

  return {
    enable,
    disable,
    toggle,
    startCurtainCall,
    finishCurtainCall,
    updateScene,
    getLevel,
    setViewActive,
    isEnabled: () => enabled,
    isCurtainMode: () => curtainMode
  };
}
