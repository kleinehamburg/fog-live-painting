import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoData } from '../server/demo-data.js';

test('demo payload follows the public /api/fog contract', () => {
  const data = createDemoData(new Date('2026-12-10T08:00:00.000Z'));
  assert.equal(data.mode, 'demo');
  assert.ok(data.stations.length >= 12);
  assert.ok(data.meanPm25 >= 0);
  assert.ok(data.spread >= 0 && data.spread <= 1);
  assert.ok(data.meanAqi >= 0);
  assert.ok(data.stations.every((station) => (
    station.pm25 >= 0
    && station.lat >= 18
    && station.lat <= 54
    && station.lon >= 73
    && station.lon <= 135
  )));
});
