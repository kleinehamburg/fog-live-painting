import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/mexico.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/mexico.json', import.meta.url)));

test('Mexico contains every presidential tenure since 1945', () => {
  assert.equal(leaders.length, 15);
  assert.equal(leaders[0].name, 'Manuel Ávila Camacho');
  assert.equal(leaders.at(-1).name, 'Claudia Sheinbaum');
  assert.equal(leaders.at(-1).isCurrent, true);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Mexico can be audited from the full presidential history', () => {
  const target = leaders.find((leader) => leader.id === 'mx-sheinbaum-2024');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'dragon');
  assert.equal(audit.blind.top3.length, 3);
});
