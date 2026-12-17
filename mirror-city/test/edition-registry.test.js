import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITIONS, getActiveEditions, getEdition, isAllowedEditionUrl } from '../core/edition-registry.js';

test('registry contains ten active editions and zero reserved lenses', () => {
  assert.equal(EDITIONS.length, 10);
  assert.deepEqual(getActiveEditions().map((edition) => edition.id), ['edition-01', 'edition-02', 'edition-03', 'edition-04', 'edition-05', 'edition-06', 'edition-07', 'edition-08', 'edition-09', 'edition-10']);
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
  assert.equal(getEdition('edition-07').title, 'Porcelain / Polka');
  assert.equal(getEdition('edition-07').port, 4325);
  assert.equal(getEdition('edition-08').title, 'Mask / Aria');
  assert.equal(getEdition('edition-08').status, 'active');
  assert.equal(getEdition('edition-08').port, 4326);
  assert.equal(getEdition('edition-09').title, 'Dougong / Gaudí');
  assert.equal(getEdition('edition-09').status, 'active');
  assert.equal(getEdition('edition-09').port, 4327);
  assert.equal(getEdition('edition-10').title, 'Strings / Sun');
  assert.equal(getEdition('edition-10').status, 'active');
  assert.equal(getEdition('edition-10').port, 4328);
  assert.equal(EDITIONS.filter((edition) => edition.status === 'coming-soon').length, 0);
});

test('all ten combined local editions can be embedded', () => {
  for (const port of [4318, 4319, 4321, 4322, 4323, 4324, 4325, 4326, 4327, 4328]) assert.equal(isAllowedEditionUrl(`http://127.0.0.1:${port}/`), true);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:4329/'), false);
  assert.equal(isAllowedEditionUrl('http://127.0.0.1:9999/'), false);
});
