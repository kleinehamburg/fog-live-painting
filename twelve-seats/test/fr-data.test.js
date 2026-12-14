import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/france.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/france.json', import.meta.url)));

test('France has a main Fifth Republic archive and a ghost Fourth Republic archive', () => {
  assert.equal(leaders.length, 35);
  assert.equal(leaders.filter((leader) => leader.layer === 'main').length, 10);
  assert.equal(leaders.filter((leader) => leader.layer === 'ghost').length, 25);
  assert.equal(leaders.at(-1).name, 'Emmanuel Macron');
  assert.equal(leaders.at(-1).isCurrent, true);
});

test('main and ghost terms meet their curation expectations', () => {
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= (leader.layer === 'main' ? 3 : 1), leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('France can be audited across its full lineage', () => {
  const target = leaders.find((leader) => leader.id === 'fr-macron-2017');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'rooster');
  assert.ok(audit.blind.evidence.length > 0);
});
