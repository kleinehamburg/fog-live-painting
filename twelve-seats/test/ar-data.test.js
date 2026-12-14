import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/argentina.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/argentina.json', import.meta.url)));

test('Argentina contains every presidential tenure since 1945', () => {
  assert.equal(leaders.length, 33);
  assert.equal(leaders[0].name, 'Edelmiro Julián Farrell');
  assert.equal(leaders.at(-1).name, 'Javier Milei');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.name === 'Juan Domingo Perón').length, 2);
  assert.equal(leaders.filter((leader) => leader.isActing).length, 8);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Argentina documents military juntas as institutional interregnums', () => {
  const ongania = leaders.find((leader) => leader.id === 'ar-ongania-1966');
  const videla = leaders.find((leader) => leader.id === 'ar-videla-1976');
  assert.match(ongania.notes, /military junta/i);
  assert.match(videla.notes, /military junta/i);
});

test('Argentina can be audited from the full presidential history', () => {
  const target = leaders.find((leader) => leader.id === 'ar-milei-2023');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'rabbit');
  assert.equal(audit.blind.top3.length, 3);
});
