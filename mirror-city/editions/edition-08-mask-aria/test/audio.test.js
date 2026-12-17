import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildAriaPhrase, createAriaEngine } from '../public/opera/audio.js';

function param(initial = 0) {
  return {
    value: initial,
    setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    cancelScheduledValues() {}, setTargetAtTime() {}
  };
}

function fakeAudioContext() {
  const calls = [];
  function FakeAudioContext() {
    calls.push('construct');
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.state = 'suspended';
    this.destination = {};
  }
  FakeAudioContext.prototype.resume = async function () { this.state = 'running'; calls.push('resume'); };
  FakeAudioContext.prototype.suspend = async function () { this.state = 'suspended'; calls.push('suspend'); };
  FakeAudioContext.prototype.createBuffer = function (channels, length) {
    return { channels, length, getChannelData: () => new Float32Array(length) };
  };
  FakeAudioContext.prototype.createGain = function () {
    return { gain: param(1), connect() {}, disconnect() {} };
  };
  FakeAudioContext.prototype.createDynamicsCompressor = function () {
    return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {} };
  };
  FakeAudioContext.prototype.createConvolver = function () { return { buffer: null, connect() {} }; };
  FakeAudioContext.prototype.createOscillator = function () {
    return {
      type: 'sine', frequency: param(440), detune: param(0), connect() {},
      start() { calls.push('start-osc'); }, stop() {}, addEventListener() {}
    };
  };
  FakeAudioContext.prototype.createBiquadFilter = function () {
    return { type: 'lowpass', frequency: param(), Q: param(), connect() {} };
  };
  FakeAudioContext.prototype.createBufferSource = function () {
    return { buffer: null, connect() {}, start() {}, stop() {}, addEventListener() {} };
  };
  return { FakeAudioContext, calls };
}

test('aria phrase is deterministic and spans a tenor C4–C5 arc', () => {
  const a = buildAriaPhrase(82041, { tempo: 92 });
  const b = buildAriaPhrase(82041, { tempo: 92 });
  assert.deepEqual(a, b);
  assert.equal(a.tempo, b.tempo);
  assert.equal(a.notes[0].note, 'C4');
  const frequencies = a.notes.map((note) => note.frequency);
  assert.ok(Math.min(...frequencies) >= 261 && Math.max(...frequencies) <= 524);
  assert.deepEqual(a.notes.slice(0, 8).map((note) => note.note), ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']);
});

test('aria includes long tenor tones, fast coloratura and a long final cadence', () => {
  const phrase = buildAriaPhrase(82041, { tempo: 92 });
  const fast = phrase.notes.filter((note) => note.duration < 0.24);
  const long = phrase.notes.filter((note) => note.duration > 0.9);
  const final = phrase.notes.at(-1);
  assert.ok(fast.length >= 10);
  assert.ok(long.length >= 2);
  assert.ok(final.duration > 1.1);
  assert.ok(final.duration === Math.max(...phrase.notes.map((note) => note.duration)));
  assert.ok(phrase.totalDuration > 8 && phrase.totalDuration < 20);
  assert.ok(phrase.notes.every((note) => note.end > note.start && note.portamento > 0));
});

test('audio context is lazy, toggles on demand and follows curtain mode', async () => {
  const { FakeAudioContext, calls } = fakeAudioContext();
  const audio = createAriaEngine({ AudioContextClass: FakeAudioContext });
  assert.equal(audio.isEnabled(), false);
  assert.deepEqual(calls, []);
  assert.equal(await audio.toggle(), true);
  assert.equal(audio.isEnabled(), true);
  assert.equal(calls[0], 'construct');
  audio.startCurtainCall({ durationMs: 1800 });
  assert.equal(audio.isCurtainMode(), true);
  audio.finishCurtainCall(1234, 96);
  assert.equal(audio.isCurtainMode(), false);
  audio.setViewActive(false);
  assert.equal(calls.includes('suspend'), true);
  audio.setViewActive(true);
  assert.equal(await audio.toggle(), false);
  assert.equal(audio.isEnabled(), false);
});

test('view switching and curtain call remain available without audio permission', () => {
  const audio = createAriaEngine({ AudioContextClass: null });
  audio.startCurtainCall({ durationMs: 1800 });
  assert.equal(audio.isCurtainMode(), true);
  audio.setViewActive(false);
  audio.setViewActive(true);
  audio.finishCurtainCall(99, 90);
  assert.equal(audio.isCurtainMode(), false);
  assert.equal(audio.isEnabled(), false);
});

test('aria synthesis is original and does not use recordings, clones or external audio', async () => {
  const source = await readFile(new URL('../public/opera/audio.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../public/opera/index.html', import.meta.url), 'utf8');
  assert.match(source, /createOscillator/);
  assert.match(source, /FORMANT/);
  assert.match(source, /Coloratura|coloratura/);
  assert.doesNotMatch(source, /speechSynthesis|<audio|fetch\(['"]https?:/);
  assert.match(html, /not a recording or voice clone/);
  assert.match(html, /original synthesis/);
});
