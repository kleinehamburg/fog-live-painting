import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition, isAllowedEditionUrl } from '../core/edition-registry.js';

test('registry contains six active editions and four reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02', 'edition-03', 'edition-04', 'edition-05', 'edition-06']);
  assert.equal(getEdition('edition-01').title, 'Dual Lens');
  assert.equal(getEdition('edition-02').title, 'Lantern / Symphony');
  assert.equal(getEdition('edition-02').port, 4319);
  assert.equal(getEdition('edition-03').title, 'Cut / Composition');
  assert.equal(getEdition('edition-03').port, 4321);
  assert.equal(getEdition('edition-04').title, 'Stitch / Impression');
  assert.equal(getEdition('edition-04').port, 4322);
  assert.equal(getEdition('edition-05').title, 'Shadow / Pop');
  assert.equal(getEdition('edition-05').port, 4323);
  assert.equal(getEdition('edition-06').title, 'Cursive / Carving');
  assert.equal(getEdition('edition-06').port, 4324);
  assert.equal(getEdition('edition-07').status, 'coming-soon');
  assert.equal(EDITIONS.filter((edition) => edition.status === 'coming-soon').length, 4);
});

test('all six combined local editions can be embedded', () => {
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4318/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4319/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4321/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4322/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4323/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4324/'), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4325/'), false);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
});
