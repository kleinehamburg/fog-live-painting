import test from 'node:test';
import assert from 'node:assert/strict';
import { averageDepth, projectPoint } from '../public/projection.js';

const camera = { yaw: 0, pitch: 0.55, zoom: 1, offsetX: 0, offsetY: 0 };

test('projectPoint places the world origin at canvas center', () => {
  assert.deepEqual(projectPoint({ x: 0, y: 0, z: 0 }, camera), { x: 960, y: 540, depth: 0 });
});

test('height raises a point and depth averages', () => {
  const ground = projectPoint({ x: 0, y: 0, z: 100 }, camera);
  const raised = projectPoint({ x: 0, y: 100, z: 100 }, camera);
  assert.ok(raised.y < ground.y);
  assert.equal(averageDepth([{ z: 20 }, { z: 40 }]), 30);
});

test('architectural perspective makes the near object wider than the far object', () => {
  const far = projectPoint({ x: 100, y: 0, z: -300 }, camera);
  const near = projectPoint({ x: 100, y: 0, z: 300 }, camera);
  assert.ok(near.x - 960 > far.x - 960);
});
