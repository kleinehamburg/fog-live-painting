import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel, evaluateHistory, predictSign } from '../public/core/prediction.js';
const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/us.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/us.json', import.meta.url)));
const nixon = leaders.find((term) => term.id === 'us-nixon-1969');
test('probabilities sum to one and top3 has three signs', () => {
  const prediction = predictSign({ history: leaders, target: nixon, events, mode: 'blind' });
  const sum = Object.values(prediction.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(prediction.top3.length, 3);
});
test('display copy cannot influence the prediction', () => {
  const before = predictSign({ history: leaders, target: nixon, events, mode: 'hindsight' });
  const changed = events.map((event) => ({ ...event, displayTitle: 'COMPLETELY DIFFERENT TEXT', displayDescription: 'Names changed.' }));
  const after = predictSign({ history: leaders, target: nixon, events: changed, mode: 'hindsight' });
  assert.deepEqual(after.distribution, before.distribution);
});
test('hindsight and blind predictions differ when term evidence is present', () => {
  const audit = buildAuditModel({ history: leaders, target: nixon, events });
  assert.notDeepEqual(audit.blind.distribution, audit.hindsight.distribution);
  assert.equal(audit.boundary, true);
  assert.equal(audit.termSign, 'rooster');
});
test('history evaluation excludes boundary cases', () => {
  const result = evaluateHistory({ history: leaders, events });
  assert.ok(result.evaluated > 0);
  assert.equal(result.excludedBoundary, 1);
  assert.equal(result.randomTop1, 1 / 12);
  assert.equal(result.randomTop3, 3 / 12);
});
