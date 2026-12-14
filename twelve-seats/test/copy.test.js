import test from 'node:test';
import assert from 'node:assert/strict';
import { COPY } from '../public/ui/copy.js';
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;
test('all interface copy is English', () => {
  for (const [key, value] of Object.entries(COPY)) {
    assert.equal(typeof value, 'string', key);
    assert.doesNotMatch(value, CJK, key);
  }
});
test('the disclaimer is exact', () => {
  assert.equal(COPY.disclaimer, 'An artistic inference, not a political forecast.');
});
