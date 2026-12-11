import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAudioFrame } from '../public/audio-analyzer.js';

function sine(frequency, sampleRate, seconds = 0.1, amplitude = 0.5) {
  const length = Math.round(sampleRate * seconds);
  return Float32Array.from({ length }, (_, index) => (
    amplitude * Math.sin(2 * Math.PI * frequency * index / sampleRate)
  ));
}

test('silence is not voiced and has near-zero level', () => {
  const sampleRate = 48000;
  const timeDomain = new Float32Array(4096);
  const frequencyDb = new Float32Array(2048).fill(-120);
  const result = analyzeAudioFrame({ timeDomain, frequencyDb, sampleRate, previousSpectrum: null });
  assert.equal(result.feature.voiced, false);
  assert.ok(result.feature.level < 0.02);
});

test('a loud low sine and quieter high sine map to different pitch and level', () => {
  const sampleRate = 48000;
  const low = analyzeAudioFrame({
    timeDomain: sine(180, sampleRate, 0.12, 0.8),
    frequencyDb: new Float32Array(2048).fill(-100),
    sampleRate,
    previousSpectrum: null
  });
  const high = analyzeAudioFrame({
    timeDomain: sine(900, sampleRate, 0.12, 0.15),
    frequencyDb: new Float32Array(2048).fill(-100),
    sampleRate,
    previousSpectrum: null
  });
  assert.equal(low.feature.voiced, true);
  assert.equal(high.feature.voiced, true);
  assert.ok(high.feature.pitch > low.feature.pitch);
  assert.ok(low.feature.level > high.feature.level);
});

test('spectral change produces positive flux', () => {
  const sampleRate = 48000;
  const timeDomain = sine(440, sampleRate);
  const firstDb = new Float32Array(2048).fill(-90);
  const secondDb = new Float32Array(2048).fill(-90);
  secondDb.fill(-30, 20, 60);
  const first = analyzeAudioFrame({ timeDomain, frequencyDb: firstDb, sampleRate, previousSpectrum: null });
  const second = analyzeAudioFrame({
    timeDomain,
    frequencyDb: secondDb,
    sampleRate,
    previousSpectrum: first.spectrum
  });
  assert.ok(second.feature.flux > first.feature.flux);
});
