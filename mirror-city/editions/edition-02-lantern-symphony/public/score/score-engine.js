import { createRng, hashString } from '../../../../shared/deterministic.js';

const ROOTS = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };
const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10]
};

const FAMILY_BASE = {
  strings: { color: '#8d3038', gain: 0.58, register: [48, 84], articulation: 'sustained' },
  woodwinds: { color: '#d39a38', gain: 0.49, register: [60, 92], articulation: 'legato' },
  brass: { color: '#c5a34f', gain: 0.54, register: [43, 76], articulation: 'firm' },
  percussion: { color: '#222525', gain: 0.43, register: [28, 48], articulation: 'accented' }
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function scalePitch(root, intervals, degree, octaveShift = 0) {
  const normalized = ((degree % intervals.length) + intervals.length) % intervals.length;
  const octave = Math.floor(degree / intervals.length) + octaveShift;
  return root + intervals[normalized] + octave * 12;
}

export function buildSymphonicScore(snapshot) {
  const seed = Number(snapshot.seed) >>> 0;
  const rng = createRng(hashString(`score:${seed}`));
  const theme = snapshot.theme || {};
  const key = ROOTS[theme.key] ? theme.key : 'C';
  const mode = MODES[theme.mode] ? theme.mode : 'major';
  const intervals = MODES[mode];
  const root = ROOTS[key];
  const tempo = clamp(Number(theme.tempo) || 84, 48, 144);
  const meter = theme.meter === '3/4' ? '3/4' : '4/4';
  const beatsPerBar = meter === '3/4' ? 3 : 4;
  const bars = 8;
  const focus = new Set(Array.isArray(theme.instrumentFocus) ? theme.instrumentFocus : ['strings', 'woodwinds']);
  const counterpoint = clamp(Number(theme.counterpoint) || 2, 2, 4);
  const dynamic = clamp(Number(theme.dynamic) || 0.65, 0.4, 0.95);

  const families = Object.fromEntries(Object.entries(FAMILY_BASE).map(([name, family]) => [
    name,
    { ...family, gain: clamp(family.gain + (focus.has(name) ? 0.2 : 0), 0.3, 0.92) }
  ]));

  const notes = [];
  const addNote = (family, bar, beat, duration, midi, velocity, extra = {}) => {
    notes.push({ bar, beat, duration, midi, family, velocity, articulation: families[family].articulation, ...extra });
  };

  for (let bar = 1; bar <= bars; bar += 1) {
    const barArc = Math.sin((bar - 1) / (bars - 1) * Math.PI) * 0.18;
    addNote('strings', bar, 1, beatsPerBar * 0.48, scalePitch(root - 12, intervals, bar + 1, 0), dynamic * 0.68);
    addNote('strings', bar, beatsPerBar === 4 ? 3 : 2, beatsPerBar * 0.36, scalePitch(root - 12, intervals, bar + 3, 0), dynamic * 0.62 + barArc);
    addNote('woodwinds', bar, 1 + (bar % 2) * 0.5, 1.1, scalePitch(root + 12, intervals, bar * 2 + 1, 0), dynamic * 0.58);
    addNote('woodwinds', bar, Math.max(2, beatsPerBar - 0.5), 0.8, scalePitch(root + 12, intervals, bar * 3 + 2, 0), dynamic * 0.54);
    if (counterpoint >= 3) addNote('woodwinds', bar, 1.5, 0.45, scalePitch(root + 12, intervals, bar * 2 + 4, 1), dynamic * 0.48);
    addNote('brass', bar, 1, Math.min(2.2, beatsPerBar * 0.55), scalePitch(root, intervals, bar + 2, 0), dynamic * 0.72);
    if (focus.has('brass') && bar % 2 === 0) addNote('brass', bar, beatsPerBar, 0.7, scalePitch(root, intervals, bar + 4, 1), dynamic * 0.64);
    addNote('percussion', bar, 1, 0.5, 36, dynamic * 0.8, { drum: bar % 3 === 0 ? 'timpani-high' : 'timpani-low' });
    if (bar % 2 === 0) addNote('percussion', bar, beatsPerBar, 0.35, 32, dynamic * 0.58, { drum: 'bass-drum' });
  }

  notes.sort((left, right) => left.bar - right.bar || left.beat - right.beat || left.family.localeCompare(right.family));
  const events = [
    { bar: 1, beat: 1, type: 'entry', family: 'strings', intensity: 0.45 },
    { bar: 2, beat: 1, type: 'entry', family: 'woodwinds', intensity: 0.52 },
    { bar: 3, beat: 1, type: 'entry', family: 'brass', intensity: 0.64 },
    { bar: 4, beat: 1, type: 'entry', family: 'percussion', intensity: 0.72 },
    { bar: 7, beat: 1, type: 'counterpoint', family: 'tutti', intensity: 0.82 },
    { bar: 8, beat: 1, type: 'cadence', family: 'tutti', intensity: 0.95 }
  ];

  return {
    seed,
    key,
    mode,
    tempo,
    meter,
    beatsPerBar,
    bars,
    duration: bars * beatsPerBar * 60 / tempo,
    families,
    notes,
    events,
    counterpoint,
    dynamic,
    motif: Array.from({ length: 16 }, (_, index) => scalePitch(root, intervals, rng.int(0, 6) + Math.floor(index / 4), rng.int(0, 1)))
  };
}
