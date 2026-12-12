import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashString, stableDay } from '../shared/deterministic.js';

test('hashString is stable and unsigned', () => {
  assert.equal(hashString('港口-2026-12-12'), hashString('港口-2026-12-12'));
  assert.notEqual(hashString('港口-2026-12-12'), hashString('港口-2026-12-13'));
  assert.ok(hashString('港口') >= 0);
});

test('createRng repeats the same sequence', () => {
  const a = createRng(42);
  const b = createRng(42);
  assert.deepEqual([a.next(), a.next(), a.next()], [b.next(), b.next(), b.next()]);
});

test('stableDay rolls over at Asia/Shanghai midnight', () => {
  assert.equal(stableDay(new Date('2026-12-11T16:30:00.000Z')), '2026-12-12');
  assert.equal(stableDay(new Date('2026-12-11T15:59:59.000Z')), '2026-12-11');
});
