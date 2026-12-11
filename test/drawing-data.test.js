import test from 'node:test';
import assert from 'node:assert/strict';
import { orderPoints } from '../public/drawing-view.js';

test('orders history by session and sequence and removes duplicates', () => {
  const points = [
    { sessionId: 2, seq: 0, x: 20 },
    { sessionId: 1, seq: 1, x: 10 },
    { sessionId: 1, seq: 0, x: 0 },
    { sessionId: 1, seq: 1, x: 10 }
  ];
  assert.deepEqual(
    orderPoints(points).map((point) => `${point.sessionId}:${point.seq}`),
    ['1:0', '1:1', '2:0']
  );
});
