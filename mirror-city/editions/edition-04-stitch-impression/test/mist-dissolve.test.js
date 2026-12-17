import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleMistDissolve } from '../public/impression/mist-dissolve.js';
test('mist dissolve progresses from defocus to full atmospheric fade', () => { const early = sampleMistDissolve(42, 0.15), middle = sampleMistDissolve(42, 0.52), late = sampleMistDissolve(42, 0.98); assert.ok(early.blur > 0); assert.ok(middle.blur > early.blur); assert.ok(middle.mistAlpha > early.mistAlpha); assert.ok(middle.colorBleed > early.colorBleed); assert.ok(late.imageAlpha <= 0.05); assert.ok(late.coverAlpha <= 0.08); });
test('reduced motion uses gentle blur without drifting particles', () => { const sample = sampleMistDissolve(42, 0.5, { reducedMotion: true }); assert.equal(sample.drift, 0); assert.ok(sample.blur > 0); });
