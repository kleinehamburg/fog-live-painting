import test from 'node:test';
import assert from 'node:assert/strict';
import { createInkCamera } from '../public/ink-camera.js';

test('ink camera clamps pan and zoom to the paper', () => {
  const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
  camera.zoom(10);
  assert.equal(camera.get().zoom, 2.2);
  camera.zoom(-10);
  assert.equal(camera.get().zoom, 0.9);
  camera.pan(9999, 9999);
  const state = camera.get();
  assert.ok(state.x <= state.maxX);
  assert.ok(state.y <= state.maxY);
  assert.equal('yaw' in state, false);
  assert.equal('pitch' in state, false);
});

test('default ink camera reveals the full 16:9 composition', () => {
  const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
  const state = camera.get();
  assert.equal(state.x, 0);
  assert.equal(state.y, 0);
  assert.equal(state.zoom, 0.9);
  assert.ok(state.maxX > 0);
  assert.ok(state.maxY > 0);
});

test('ink camera pans and resets without rotation state', () => {
  const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
  camera.zoom(0.6);
  camera.pan(-80, 40);
  assert.ok(camera.get().x < 0);
  camera.reset();
  assert.equal(camera.get().x, 0);
  assert.equal(camera.get().zoom, 0.9);
});
