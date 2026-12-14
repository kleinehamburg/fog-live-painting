import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/italy.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/italy.json', import.meta.url)));

test('Italy contains every prime ministerial tenure since 1945', () => {
  assert.equal(leaders.length, 46);
  assert.equal(leaders[0].name, 'Ferruccio Parri');
  assert.equal(leaders.at(-1).name, 'Giorgia Meloni');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.name === 'Amintore Fanfani').length, 5);
  assert.equal(leaders.filter((leader) => leader.name === 'Giulio Andreotti').length, 3);
  assert.equal(leaders.filter((leader) => leader.name === 'Silvio Berlusconi').length, 3);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Italy can be audited from the full prime ministerial history', () => {
  const target = leaders.find((leader) => leader.id === 'it-meloni-2022');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'tiger');
  assert.equal(audit.blind.top3.length, 3);
});
