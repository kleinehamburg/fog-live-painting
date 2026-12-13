import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition, isAllowedEditionUrl } from '../core/edition-registry.js';
test('registry contains two active editions and eight reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02']);
  assert.equal(getEdition('edition-01').title, 'Dual Lens');
  assert.equal(getEdition('edition-02').title, 'Lantern / Symphony');
  assert.equal(getEdition('edition-02').port, 4319);
  assert.equal(getEdition('edition-03').status, 'coming-soon');
});
test('both combined local editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4321/'), false);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
});
