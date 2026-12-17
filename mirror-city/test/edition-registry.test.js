import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition, isAllowedEditionUrl } from '../core/edition-registry.js';
test('registry contains three active editions and seven reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02', 'edition-03']);
  assert.equal(getEdition('edition-01').title, 'Dual Lens');
  assert.equal(getEdition('edition-02').title, 'Lantern / Symphony');
  assert.equal(getEdition('edition-02').port, 4319);
  assert.equal(getEdition('edition-03').title, 'Cut / Composition');
  assert.equal(getEdition('edition-03').port, 4321);
  assert.equal(getEdition('edition-04').status, 'coming-soon');
});
test('all three combined local editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4321/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4322/'), false);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
});
