import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/germany.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/germany.json', import.meta.url)));

test('Germany has a complete Federal Chancellor archive', () => {
  assert.equal(leaders.length, 10);
  assert.equal(leaders[0].name, 'Konrad Adenauer');
  assert.equal(leaders.at(-1).name, 'Friedrich Merz');
  assert.equal(leaders.at(-1).isCurrent, true);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 3, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Germany can be audited from the full chancellor history', () => {
  const target = leaders.find((leader) => leader.id === 'de-merz-2025');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'snake');
  assert.equal(audit.blind.top3.length, 3);
});
