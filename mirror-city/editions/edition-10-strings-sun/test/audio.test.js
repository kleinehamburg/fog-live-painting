import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildGuzhengPhrase, createGuzhengEngine } from '../public/guzheng/audio.js';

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
  FakeAudioContext.prototype.createGain = function () { return { gain: param(1), connect() {}, disconnect() {} }; };
  FakeAudioContext.prototype.createDynamicsCompressor = function () {
    return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {} };
  };
  FakeAudioContext.prototype.createConvolver = function () { return { buffer: null, connect() {} }; };
  FakeAudioContext.prototype.createOscillator = function () {
    return { type: 'sine', frequency: param(440), detune: param(0), connect() {}, start() { calls.push('start-osc'); }, stop() {}, addEventListener() {} };
  };
  FakeAudioContext.prototype.createBiquadFilter = function () {
    return { type: 'lowpass', frequency: param(), Q: param(), connect() {} };
  };
  FakeAudioContext.prototype.createBufferSource = function () {
    return { buffer: null, connect() {}, start() {}, stop() {}, addEventListener() {} };
  };
  return { FakeAudioContext, calls };
}

test('guzheng phrase is deterministic and built from a pentatonic scale', () => {
  const a = buildGuzhengPhrase(102041, { tempo: 84 });
  const b = buildGuzhengPhrase(102041, { tempo: 84 });
  assert.deepEqual(a, b);
  assert.ok(a.tempo >= 68 && a.tempo <= 104);
  assert.equal(a.notes[0].note, 'D3');
  assert.ok(a.notes.every((note) => a.scale.includes(note.note)));
  assert.ok(a.notes.some((note) => note.note === 'D6'));
  assert.ok(a.notes.some((note) => note.note === 'D3' && note.technique === 'harmonic'));
});

test('guzheng phrase includes flowing melody, bends, vibrato, glissandi and tremolo', () => {
  const phrase = buildGuzhengPhrase(102041, { tempo: 84 });
  assert.ok(phrase.notes.filter((note) => note.technique === 'gliss').length >= 18);
  assert.ok(phrase.notes.some((note) => note.bendFrom && note.bendFrom !== note.frequency));
  assert.ok(phrase.notes.filter((note) => note.vibrato > 0).length >= 8);
  assert.ok(phrase.notes.filter((note) => note.technique === 'tremolo').length >= 6);
  assert.ok(phrase.notes.at(-1).duration > 1.2);
  assert.ok(phrase.totalDuration > 9.5 && phrase.totalDuration < 20);
});

test('guzheng audio context is lazy and follows sound, dissolve and view state', async () => {
  const { FakeAudioContext, calls } = fakeAudioContext();
  const audio = createGuzhengEngine({ AudioContextClass: FakeAudioContext });
  assert.equal(audio.isEnabled(), false);
  assert.deepEqual(calls, []);
  assert.equal(await audio.toggle(), true);
  assert.equal(audio.isEnabled(), true);
  assert.equal(calls[0], 'construct');
  assert.ok(calls.includes('start-osc'));
  audio.startDissolveCall({ durationMs: 1800 });
  assert.equal(audio.isDissolveMode(), true);
  audio.finishDissolveCall(1234, 86);
  assert.equal(audio.isDissolveMode(), false);
  audio.setViewActive(false);
  assert.ok(calls.includes('suspend'));
  audio.setViewActive(true);
  assert.ok(calls.includes('resume'));
  assert.equal(await audio.toggle(), false);
  assert.equal(audio.isEnabled(), false);
});

test('dissolve and view state remain safe when audio permission is unavailable', () => {
  const audio = createGuzhengEngine({ AudioContextClass: null });
  audio.startDissolveCall({ durationMs: 1800 });
  assert.equal(audio.isDissolveMode(), true);
  audio.setViewActive(false);
  audio.setViewActive(true);
  audio.finishDissolveCall(99, 84);
  assert.equal(audio.isDissolveMode(), false);
  assert.equal(audio.isEnabled(), false);
});

test('guzheng synthesis is original and uses no recordings or external audio', async () => {
  const source = await readFile(new URL('../public/guzheng/audio.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../public/guzheng/index.html', import.meta.url), 'utf8');
  assert.match(source, /createOscillator/);
  assert.match(source, /exponentialRampToValueAtTime/);
  assert.match(source, /gliss/);
  assert.doesNotMatch(source, /speechSynthesis|<audio|fetch\(['"]https?:/);
  assert.match(html, /not a recording/);
  assert.match(html, /original Web Audio synthesis/);
});
