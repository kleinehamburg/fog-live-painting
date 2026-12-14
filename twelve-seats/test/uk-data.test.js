import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { calculateBirthSign, calculateTermSign } from '../public/core/zodiac.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/uk.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/uk.json', import.meta.url)));

test('the UK archive contains every prime minister from Churchill through Starmer', () => {
  assert.equal(leaders.length, 20);
  assert.equal(leaders[0].name, 'Winston Churchill');
  assert.equal(leaders.at(-1).name, 'Keir Starmer');
  assert.equal(leaders.at(-1).isCurrent, true);
});

test('Attlee is a boundary case and every UK term is curated', () => {
  const attlee = leaders.find((leader) => leader.id === 'uk-attlee-1945');
  assert.deepEqual(calculateBirthSign(attlee.birthDate), {
    primary: 'horse',
    alternate: 'goat',
    confidence: 'boundary',
    convention: 'lunar-new-year'
  });
  assert.deepEqual(calculateTermSign(attlee.startDate), { sign: 'rooster', convention: 'gregorian-year' });
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 3, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('a UK term can be audited without using display copy as model input', () => {
  const target = leaders.find((leader) => leader.id === 'uk-thatcher-1979');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'goat');
  assert.ok(audit.blind.evidence.length > 0);
});
