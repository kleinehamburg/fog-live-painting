import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition, isAllowedEditionUrl } from '../core/edition-registry.js';
test('registry contains one active combined edition and nine reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01']);
  assert.equal(getEdition('edition-01').title, 'Dual Mirror');
  assert.equal(getEdition('edition-01').port, 4318);
  assert.equal(getEdition('edition-02').status, 'coming-soon');
  assert.equal(getEdition('edition-03').status, 'coming-soon');
});
test('only the combined local edition can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), false);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
});
