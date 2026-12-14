import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/eu.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/eu.json', import.meta.url)));

test('the European Union archive contains the full Commission presidency', () => {
  assert.equal(leaders.length, 14);
  assert.equal(leaders[0].name, 'Walter Hallstein');
  assert.equal(leaders.at(-1).name, 'Ursula von der Leyen');
  assert.equal(leaders.at(-1).isCurrent, true);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('the European Union can be audited from Commission history', () => {
  const target = leaders.find((leader) => leader.id === 'eu-von-der-leyen-2019');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'pig');
  assert.equal(audit.blind.top3.length, 3);
});
