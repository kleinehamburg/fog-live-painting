import test from 'node:test';
import assert from 'node:assert/strict';
import { createSymphonyAudio } from '../public/score/audio-engine.js';

function fakeAudioContext() {
  const calls = [];
  function FakeAudioContext() {
    calls.push('construct');
    this.currentTime = 0;
    this.destination = {};
    this.state = 'running';
  }
  FakeAudioContext.prototype.resume = async function () { calls.push('resume'); };
  FakeAudioContext.prototype.close = async function () { calls.push('close'); };
  return { FakeAudioContext, calls };
}

test('audio context is not constructed before explicit enable', async () => {
  const { FakeAudioContext, calls } = fakeAudioContext();
  const audio = createSymphonyAudio({ AudioContextClass: FakeAudioContext, createVoice: () => ({ start() {}, stop() {} }) });
  assert.equal(audio.isEnabled(), false);
  assert.deepEqual(calls, []);
  const result = await audio.enable();
  assert.equal(result.ok, true);
  assert.deepEqual(calls, ['construct', 'resume']);
});

test('disable fades and marks audio disabled', async () => {
  const { FakeAudioContext } = fakeAudioContext();
  const audio = createSymphonyAudio({ AudioContextClass: FakeAudioContext, createVoice: () => ({ start() {}, stop() {} }) });
  await audio.enable();
  await audio.disable();
  assert.equal(audio.isEnabled(), false);
});

test('audio unavailable leaves visuals unaffected', async () => {
  const audio = createSymphonyAudio({ AudioContextClass: null });
  const result = await audio.enable();
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'AUDIO_UNAVAILABLE');
  assert.equal(audio.isEnabled(), false);
});
