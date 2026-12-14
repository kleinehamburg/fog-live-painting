import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';
import { buildAuditCard, saveAuditCard } from '../public/core/audit-card.js';
import { buildForecastModel } from '../public/ui/forecast.js';
const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/us.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/us.json', import.meta.url)));
const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url)));
const usa = countries.find((country) => country.id === 'usa');
const nixon = leaders.find((term) => term.id === 'us-nixon-1969');
test('a future forecast returns all twelve sign probabilities', () => {
  const forecast = buildForecastModel({ country: usa, history: leaders, events, targetYear: 2029 });
  assert.equal(Object.keys(forecast.prediction.distribution).length, 12);
  assert.equal(forecast.termSign, 'rooster');
});
test('an audit card contains the required fields', () => {
  const audit = buildAuditModel({ history: leaders, target: nixon, events });
  const card = buildAuditCard({ model: { countryName: 'United States', termLabel: '1969-1974' }, guess: 'ox', confidence: 'high', audit, sourceIds: ['source'] });
  assert.equal(card.actual, 'rat');
  assert.equal(card.alternate, 'ox');
  assert.equal(card.termSign, 'rooster');
  assert.equal(card.boundary, true);
  assert.ok(Array.isArray(card.blindTop3));
  assert.equal(card.disclaimer, 'An artistic inference, not a political forecast.');
});
test('saveAuditCard writes to storage', () => {
  const memory = new Map();
  saveAuditCard({ id: 'card-1' }, { setItem: (key, value) => memory.set(key, value) });
  assert.deepEqual(JSON.parse(memory.get('twelve-seats-audit-v1')), { id: 'card-1' });
});
