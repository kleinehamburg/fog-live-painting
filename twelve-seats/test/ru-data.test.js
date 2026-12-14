import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/russia.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/russia.json', import.meta.url)));

test('Russia has a main Russian Federation archive and a USSR ghost layer', () => {
  assert.equal(leaders.length, 11);
  assert.equal(leaders.filter((leader) => leader.layer === 'main').length, 4);
  assert.equal(leaders.filter((leader) => leader.layer === 'ghost').length, 7);
  assert.equal(leaders.at(-1).name, 'Vladimir Putin');
  assert.equal(leaders.at(-1).isCurrent, true);
});

test('Russian terms have curated events and readings', () => {
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Russia can be audited across the USSR and Russian Federation', () => {
  const target = leaders.find((leader) => leader.id === 'ru-putin-2012');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'dragon');
  assert.equal(audit.blind.top3.length, 3);
});
