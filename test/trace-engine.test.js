import test from 'node:test';
import assert from 'node:assert/strict';
import { CANVAS, advanceTrace, createTraceState } from '../server/trace-engine.js';

const loudLow = { level: 0.95, pitch: 0.08, centroid: 0.2, flux: 0.02, voiced: true };
const quietHigh = { level: 0.12, pitch: 0.96, centroid: 0.82, flux: 0.02, voiced: true };

test('silence pauses without changing the point', () => {
  const state = createTraceState();
  const result = advanceTrace(state, { level: 0, pitch: 0, centroid: 0, flux: 0, voiced: false });
  assert.equal(result.point, null);
  assert.deepEqual(result.state, state);
});

test('low pitch produces a thicker line than high pitch', () => {
  const low = advanceTrace(createTraceState(), loudLow);
  const high = advanceTrace(createTraceState(), quietHigh);
  assert.ok(low.point.width > high.point.width);
});

test('louder sound produces a darker line', () => {
  const low = advanceTrace(createTraceState(), loudLow);
  const high = advanceTrace(createTraceState(), quietHigh);
  assert.ok(low.point.lightness < high.point.lightness);
});

test('spectral change turns the direction', () => {
  const first = advanceTrace(createTraceState(), { ...loudLow, pitch: 0.4, flux: 0 });
  const straight = advanceTrace(first.state, { ...loudLow, pitch: 0.4, flux: 0 });
  const turned = advanceTrace(first.state, { ...loudLow, pitch: 0.9, flux: 0.95 });
  const straightDelta = Math.abs(straight.state.angle - first.state.angle);
  const turnedDelta = Math.abs(turned.state.angle - first.state.angle);
  assert.ok(turnedDelta > straightDelta);
});

test('points reflect at every boundary and remain inside the margins', () => {
  const cases = [
    { x: 30, y: 540, angle: Math.PI, valid: (p) => p.x >= CANVAS.margin },
    { x: 1890, y: 540, angle: 0, valid: (p) => p.x <= CANVAS.width - CANVAS.margin },
    { x: 960, y: 30, angle: -Math.PI / 2, valid: (p) => p.y >= CANVAS.margin },
    { x: 960, y: 1050, angle: Math.PI / 2, valid: (p) => p.y <= CANVAS.height - CANVAS.margin },
    { x: 30, y: 30, angle: -Math.PI * 0.75, valid: (p) => p.x >= 24 && p.y >= 24 }
  ];
  for (const item of cases) {
    const result = advanceTrace(createTraceState(item), loudLow);
    assert.ok(result.point, 'expected a confirmed point');
    assert.ok(item.valid(result.point), `point escaped: ${JSON.stringify(result.point)}`);
  }
});
