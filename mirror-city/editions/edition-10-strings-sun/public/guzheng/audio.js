import { createRng, hashString } from '../../../../shared/deterministic.js';

const NOTE = {
  D3: 146.83, E3: 164.81, 'F#3': 185.00, A3: 220.00, B3: 246.94,
  D4: 293.66, E4: 329.63, 'F#4': 369.99, A4: 440.00, B4: 493.88,
  D5: 587.33, E5: 659.25, 'F#5': 739.99, A5: 880.00, B5: 987.77, D6: 1174.66
};
const PENTATONIC = ['D3', 'E3', 'F#3', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function buildGuzhengPhrase(seed, { tempo = 84 } = {}) {
  const key = Number(seed) >>> 0;
  const rng = createRng(hashString(`guzheng-audio:${key}`));
  const baseTempo = clamp(Math.round(tempo + rng.int(-4, 5)), 68, 104);
  const beat = 60 / baseTempo;
  const notes = [];
  let cursor = 0;

  const add = (noteName, beats, options = {}) => {
    const frequency = NOTE[noteName];
    if (!frequency) return;
    notes.push({
      note: noteName,
      frequency,
      start: cursor * beat,
      duration: beats * beat * (options.gate ?? 0.94),
      beats,
      velocity: options.velocity ?? (0.5 + rng.next() * 0.18),
      technique: options.technique || 'pluck',
      bendFrom: options.bendFrom ? NOTE[options.bendFrom] : null,
      vibrato: options.vibrato ?? 0,
      gate: options.gate ?? 0.94
    });
    cursor += beats;
  };

  // Low open strings establish the mountain resonance.
  add('D3', 1.15, { technique: 'open', velocity: 0.72, vibrato: 5, gate: 0.98 });
  add('A3', 1.32, { technique: 'open', velocity: 0.68, vibrato: 6, gate: 0.98 });

  // Upward pentatonic glissando, like water climbing over stone.
  const climb = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'];
  climb.forEach((name, index) => add(name, 0.17 + (index === climb.length - 1 ? 0.2 : 0), {
    technique: 'gliss',
    velocity: 0.42 + index * 0.024,
    vibrato: index > 7 ? 8 : 0,
    gate: 0.72
  }));

  // Flowing melody with pitch bends and vibrato.
  const motifs = [
    [['A4', 0.68, { bendFrom: 'F#4', vibrato: 12 }], ['B4', 0.48, {}], ['D5', 0.92, { vibrato: 18 }], ['F#5', 0.46, { bendFrom: 'E5', vibrato: 9 }], ['E5', 0.54, {}], ['D5', 0.74, { vibrato: 15 }], ['B4', 0.46, {}], ['A4', 1.08, { vibrato: 21 }]],
    [['B4', 0.66, { bendFrom: 'A4', vibrato: 12 }], ['D5', 0.52, {}], ['E5', 0.86, { vibrato: 17 }], ['F#5', 0.52, { bendFrom: 'E5', vibrato: 8 }], ['A5', 0.58, {}], ['F#5', 0.56, { vibrato: 16 }], ['E5', 0.48, {}], ['D5', 1.12, { vibrato: 22 }]],
    [['F#4', 0.62, { bendFrom: 'E4', vibrato: 10 }], ['A4', 0.5, {}], ['B4', 0.82, { vibrato: 17 }], ['D5', 0.48, { bendFrom: 'B4', vibrato: 8 }], ['F#5', 0.62, {}], ['D5', 0.58, { vibrato: 14 }], ['B4', 0.46, {}], ['A4', 1.05, { vibrato: 20 }]]
  ];
  const motif = motifs[rng.int(0, motifs.length - 1)];
  motif.forEach(([name, beats, options]) => add(name, beats, { ...options, velocity: 0.6 + rng.next() * 0.12 }));

  // Tremolo cluster evokes shimmering water.
  ['A4', 'B4', 'A4', 'B4', 'D5', 'B4'].forEach((name, index) => add(name, 0.14, {
    technique: 'tremolo',
    velocity: 0.54 + index * 0.018,
    vibrato: 0,
    gate: 0.66
  }));

  // Downward glissando returns to the low register.
  const descend = ['D6', 'B5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'F#4', 'E4', 'D4'];
  descend.forEach((name, index) => add(name, index === descend.length - 1 ? 0.42 : 0.16, {
    technique: 'gliss',
    velocity: 0.56 - index * 0.021,
    vibrato: 0,
    gate: 0.7
  }));

  // Final open string and harmonic octave.
  add('A3', 0.22, { technique: 'harmonic', velocity: 0.42, vibrato: 8, gate: 0.72 });
  add('D3', 2.15, { technique: 'harmonic', velocity: 0.67, vibrato: 10, gate: 0.99 });
  notes.forEach((note) => { note.end = note.start + note.duration; });

  return { notes, totalDuration: cursor * beat, tempo: baseTempo, beat, seed: key, scale: PENTATONIC };
}

function createImpulse(context, seconds = 2.4, decay = 2.6) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  const rng = createRng(1010);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) data[i] = (rng.next() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return buffer;
}

function createNoiseBuffer(context, seconds = 1.4) {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  const rng = createRng(2020);
  for (let i = 0; i < length; i += 1) data[i] = rng.next() * 2 - 1;
  return buffer;
}

export function createGuzhengEngine({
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
  let noiseBuffer = null;
  let enabled = false;
  let dissolveMode = false;
  let currentSeed = 102041;
  let currentTempo = 84;
  let currentNotes = [];
  let phraseStartCtx = 0;
  let sources = [];
  let timers = [];
  let dissolveLevel = 0;
  let lastDissolveDuration = 3600;
  let viewActive = true;

  function trackSource(node) {
    sources.push(node);
    try { node.addEventListener('ended', () => { sources = sources.filter((item) => item !== node); }); } catch {}
  }

  function clearSources() {
    timers.forEach((timer) => clearTimeout(timer));
    timers = [];
    if (ctx) {
      const stopAt = ctx.currentTime + 0.05;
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
    compressor.attack.value = 0.006;
    compressor.release.value = 0.24;
    voiceBus = ctx.createGain();
    voiceBus.gain.value = 1;
    dryGain = ctx.createGain();
    dryGain.gain.value = 0.84;
    wetGain = ctx.createGain();
    wetGain.gain.value = 0.22;
    convolver = ctx.createConvolver();
    convolver.buffer = createImpulse(ctx, 2.4, 2.6);
    noiseBuffer = createNoiseBuffer(ctx, 1.4);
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

  function schedulePluck(note, index, startAt) {
    const t0 = startAt + note.start;
    const ring = note.technique === 'open' || note.technique === 'harmonic' ? 1.8 : (note.technique === 'gliss' ? 0.5 : 1.05);
    const end = t0 + Math.min(3.4, note.duration + ring);
    const peak = Math.max(0.001, note.velocity * 0.3);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc3.type = 'sine';
    osc2.detune.value = 3;
    osc3.detune.value = -4;

    const bend = note.bendFrom && note.bendFrom !== note.frequency;
    [osc1, osc2, osc3].forEach((osc, oscIndex) => {
      const ratio = oscIndex === 0 ? 1 : oscIndex === 1 ? 2 : 3;
      if (bend && oscIndex === 0) {
        osc.frequency.setValueAtTime(note.bendFrom, t0);
        osc.frequency.exponentialRampToValueAtTime(note.frequency, t0 + 0.11);
      } else {
        osc.frequency.setValueAtTime(note.frequency * ratio, t0);
      }
    });

    let lfo = null;
    let lfoGain = null;
    if (note.vibrato > 0) {
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 5.1 + (index % 4) * 0.16;
      lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0, t0);
      lfoGain.gain.linearRampToValueAtTime(note.vibrato, t0 + Math.min(0.3, note.duration * 0.55));
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.detune);
      lfoGain.connect(osc2.detune);
    }

    const mix = ctx.createGain();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.58;
    g2.gain.value = note.technique === 'open' || note.technique === 'harmonic' ? 0.3 : 0.2;
    g3.gain.value = note.technique === 'gliss' ? 0.13 : 0.07;
    osc1.connect(g1); g1.connect(mix);
    osc2.connect(g2); g2.connect(mix);
    osc3.connect(g3); g3.connect(mix);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 90;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(note.technique === 'gliss' ? 5200 : 3600, t0);
    lowpass.frequency.exponentialRampToValueAtTime(1200, end);
    mix.connect(highpass);
    highpass.connect(lowpass);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(peak, t0 + 0.005);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.42), t0 + Math.min(0.18, note.duration * 0.55));
    env.gain.exponentialRampToValueAtTime(0.0001, end);
    lowpass.connect(env);
    env.connect(voiceBus);

    // Short pick noise gives each glissando a crisp plucked attack.
    const pick = ctx.createBufferSource();
    pick.buffer = noiseBuffer;
    const pickFilter = ctx.createBiquadFilter();
    pickFilter.type = 'bandpass';
    pickFilter.frequency.value = note.technique === 'gliss' ? 3900 : 2800;
    pickFilter.Q.value = 1.4;
    const pickGain = ctx.createGain();
    pickGain.gain.setValueAtTime(0.0001, t0);
    pickGain.gain.linearRampToValueAtTime(note.technique === 'gliss' ? 0.024 : 0.04, t0 + 0.004);
    pickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
    pick.connect(pickFilter);
    pickFilter.connect(pickGain);
    pickGain.connect(voiceBus);
    pick.start(t0);
    pick.stop(t0 + 0.09);
    trackSource(pick);

    osc1.start(t0); osc2.start(t0); osc3.start(t0);
    osc1.stop(end + 0.03); osc2.stop(end + 0.03); osc3.stop(end + 0.03);
    [osc1, osc2, osc3].forEach(trackSource);
    if (lfo) { lfo.start(t0); lfo.stop(end + 0.03); trackSource(lfo); }
  }

  function startPhrase(offset = 0) {
    if (!enabled || dissolveMode || !viewActive) return;
    ensureContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    clearSources();
    const now = ctx.currentTime;
    const startAt = now + 0.08;
    const phrase = buildGuzhengPhrase((currentSeed + offset) >>> 0, { tempo: currentTempo });
    currentNotes = phrase.notes;
    phraseStartCtx = startAt;
    fadeMasterTo(0.46, now, 0.06);
    phrase.notes.forEach((note, index) => schedulePluck(note, index, startAt));
    const loopTimer = setTimeout(() => {
      if (enabled && !dissolveMode && viewActive) startPhrase(offset + 1);
    }, (phrase.totalDuration + 0.85) * 1000);
    timers.push(loopTimer);
  }

  function startDissolveCall({ durationMs = 3600 } = {}) {
    dissolveMode = true;
    lastDissolveDuration = durationMs;
    dissolveLevel = 0;
    if (!enabled) return;
    ensureContext();
    clearSources();
    const now = ctx.currentTime;
    const startAt = now + 0.04;
    fadeMasterTo(0.42, now, 0.05);
    const mistNotes = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6'];
    mistNotes.forEach((name, index) => schedulePluck({
      note: name,
      frequency: NOTE[name],
      start: index * 0.085,
      duration: 0.18,
      velocity: 0.52 - index * 0.02,
      technique: 'gliss',
      bendFrom: null,
      vibrato: index > 7 ? 8 : 0
    }, index, startAt));
    schedulePluck({
      note: 'D3', frequency: NOTE.D3, start: 1.05, duration: 1.65,
      velocity: 0.42, technique: 'harmonic', bendFrom: null, vibrato: 10
    }, 0, startAt);
    // Soft airy rush underneath the mist.
    const rush = ctx.createBufferSource();
    rush.buffer = noiseBuffer;
    const rushFilter = ctx.createBiquadFilter();
    rushFilter.type = 'bandpass';
    rushFilter.frequency.value = 760;
    rushFilter.Q.value = 0.55;
    const rushGain = ctx.createGain();
    const duration = Math.max(1.4, durationMs / 1000);
    rushGain.gain.setValueAtTime(0.0001, startAt);
    rushGain.gain.linearRampToValueAtTime(0.045, startAt + duration * 0.35);
    rushGain.gain.setValueAtTime(0.045, startAt + duration * 0.58);
    rushGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration * 0.9);
    rush.connect(rushFilter); rushFilter.connect(rushGain); rushGain.connect(voiceBus);
    rush.start(startAt); rush.stop(startAt + duration * 0.92);
    trackSource(rush);
    dissolveLevel = 0.46;
  }

  async function enable() {
    if (enabled) return true;
    ensureContext();
    if (viewActive && ctx.state === 'suspended') await ctx.resume();
    enabled = true;
    if (dissolveMode) startDissolveCall({ durationMs: lastDissolveDuration });
    else startPhrase(0);
    return true;
  }

  function disable() {
    enabled = false;
    dissolveLevel = 0;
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

  function finishDissolveCall(seed, tempo) {
    currentSeed = Number(seed) >>> 0;
    currentTempo = tempo;
    dissolveMode = false;
    dissolveLevel = 0;
    if (!enabled || !viewActive) return;
    ensureContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    startPhrase(0);
  }

  function updateScene(seed, tempo) {
    currentSeed = Number(seed) >>> 0;
    currentTempo = tempo;
    if (enabled && !dissolveMode && viewActive) startPhrase(0);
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
    if (enabled && !dissolveMode) {
      startPhrase(0);
      return;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function getLevel() {
    if (!enabled || !ctx) return 0;
    if (dissolveMode) return dissolveLevel * (0.68 + 0.28 * Math.sin(ctx.currentTime * 2.2));
    if (!currentNotes.length) return 0;
    const t = ctx.currentTime - phraseStartCtx;
    const note = currentNotes.find((item) => t >= item.start && t <= item.end);
    if (!note) return 0.05;
    const progress = clamp((t - note.start) / note.duration, 0, 1);
    return 0.18 + 0.82 * Math.sin(Math.PI * progress) * clamp(note.velocity + 0.22, 0.4, 1);
  }

  return {
    enable,
    disable,
    toggle,
    startDissolveCall,
    finishDissolveCall,
    updateScene,
    getLevel,
    setViewActive,
    isEnabled: () => enabled,
    isDissolveMode: () => dissolveMode
  };
}
