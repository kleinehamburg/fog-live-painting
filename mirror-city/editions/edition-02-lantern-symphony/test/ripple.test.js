import test from 'node:test';
import assert from 'node:assert/strict';
import { createRippleState, sampleRippleState } from '../public/lantern/ripple.js';

test('ripples expand and fully release the image', () => {
  const state = createRippleState(42, 1920, 1080);
  assert.ok(state.impacts.length >= 3);
  const early = sampleRippleState(state, 0.18);
  const late = sampleRippleState(state, 0.94);
  assert.ok(early.rings.length > 0);
  assert.ok(early.refraction > 0);
  assert.ok(late.coverOpacity >= 0.95);
});

test('reduced motion uses a wet fade without wave displacement', () => {
  const state = createRippleState(42, 1920, 1080);
  const sample = sampleRippleState(state, 0.5, { reducedMotion: true });
  assert.equal(sample.displacement, 0);
  assert.ok(sample.wetFade > 0);
});
