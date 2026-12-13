const FAMILY_SETTINGS = {
  strings: { wave: 'sine', filter: 1800, attack: 0.22, release: 0.8 },
  woodwinds: { wave: 'triangle', filter: 3200, attack: 0.05, release: 0.32 },
  brass: { wave: 'sawtooth', filter: 1150, attack: 0.08, release: 0.45 },
  percussion: { wave: 'noise', filter: 520, attack: 0.005, release: 0.25 }
};

const midiToHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function createNoiseBuffer(context, duration) {
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
  return buffer;
}

function defaultCreateVoice({ context, note, family, when, duration }) {
  const settings = FAMILY_SETTINGS[family] || FAMILY_SETTINGS.strings;
  const gain = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(settings.filter, when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.01, note.velocity || 0.4), when + settings.attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration + settings.release);
  filter.connect(gain);
  gain.connect(context.destination);

  let source;
  if (family === 'percussion') {
    source = context.createBufferSource();
    source.buffer = createNoiseBuffer(context, duration + settings.release);
  } else {
    source = context.createOscillator();
    source.type = settings.wave;
    source.frequency.setValueAtTime(midiToHz(note.midi), when);
  }
  source.connect(filter);
  return {
    start() { source.start(when); },
    stop() {
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
      try { gain.disconnect(); } catch {}
    }
  };
}

export function createSymphonyAudio({
  AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext || null,
  createVoice = defaultCreateVoice
} = {}) {
  let context = null;
  let enabled = false;
  let activeVoices = [];

  function stopActive() {
    activeVoices.forEach((voice) => {
      try { voice.stop(); } catch {}
    });
    activeVoices = [];
  }

  async function enable() {
    if (!AudioContextClass) return { ok: false, reason: 'AUDIO_UNAVAILABLE' };
    try {
      if (!context) context = new AudioContextClass();
      if (context.resume) await context.resume();
      enabled = true;
      return { ok: true };
    } catch {
      enabled = false;
      return { ok: false, reason: 'AUDIO_UNAVAILABLE' };
    }
  }

  async function disable() {
    stopActive();
    enabled = false;
  }

  function stop() {
    stopActive();
  }

  function scheduleNotes(notes, score, offsetSeconds = 0) {
    if (!enabled || !context) return;
    const secondsPerBeat = 60 / score.tempo;
    const startAt = context.currentTime + 0.08;
    notes.forEach((note) => {
      const when = startAt + offsetSeconds + ((note.bar - 1) * score.beatsPerBar + note.beat - 1) * secondsPerBeat;
      const duration = Math.max(0.08, note.duration * secondsPerBeat);
      const voice = createVoice({ context, note, family: note.family, when, duration });
      voice.start(when);
      activeVoices.push(voice);
    });
  }

  function playScore(score) {
    if (!enabled) return { ok: false, reason: 'AUDIO_DISABLED' };
    stopActive();
    scheduleNotes(score.notes, score);
    return { ok: true };
  }

  function startExit(score) {
    if (!enabled || !context) return null;
    stopActive();
    const secondsPerBeat = 60 / score.tempo;
    const cues = [
      { family: 'strings', start: 0, midi: 52, duration: 2.2 },
      { family: 'woodwinds', start: 0.85, midi: 76, duration: 1.7 },
      { family: 'brass', start: 1.7, midi: 47, duration: 1.5 },
      { family: 'percussion', start: 2.55, midi: 36, duration: 1.1 }
    ];
    cues.forEach((cue) => {
      const note = { midi: cue.midi, velocity: 0.55, duration: cue.duration / secondsPerBeat };
      const voice = createVoice({ context, note, family: cue.family, when: context.currentTime + 0.08 + cue.start, duration: cue.duration });
      voice.start(context.currentTime + 0.08 + cue.start);
      activeVoices.push(voice);
    });
    [48, 55, 60, 64, 67, 72].forEach((midi, index) => {
      const note = { midi, velocity: 0.32, duration: 2.4 / secondsPerBeat };
      const voice = createVoice({ context, note, family: index < 3 ? 'brass' : 'strings', when: context.currentTime + 3.48, duration: 2.4 });
      voice.start(context.currentTime + 3.48);
      activeVoices.push(voice);
    });
    return { ok: true };
  }

  return { enable, disable, stop, playScore, startExit, isEnabled: () => enabled };
}
