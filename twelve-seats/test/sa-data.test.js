import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/saudi-arabia.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/saudi-arabia.json', import.meta.url)));

test('Saudi Arabia contains every effective executive tenure since 1945', () => {
  assert.equal(leaders.length, 8);
  assert.equal(leaders[0].name, 'Abdulaziz ibn Saud');
  assert.equal(leaders.at(-1).name, 'Mohammed bin Salman');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.at(-1).office, 'Prime Minister / effective executive');
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Saudi Arabia distinguishes King Salman from the current effective executive', () => {
  const salman = leaders.find((leader) => leader.id === 'sa-salman-2015');
  const mbs = leaders.find((leader) => leader.id === 'sa-mbs-2022');
  assert.match(salman.notes, /head of state/i);
  assert.match(mbs.notes, /King Salman remains head of state/i);
});

test('Saudi Arabia can be audited from the full executive history', () => {
  const target = leaders.find((leader) => leader.id === 'sa-mbs-2022');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'tiger');
  assert.equal(audit.blind.top3.length, 3);
});
