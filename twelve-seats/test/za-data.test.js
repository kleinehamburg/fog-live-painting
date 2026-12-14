import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/south-africa.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/south-africa.json', import.meta.url)));

test('South Africa contains every effective executive tenure since 1945', () => {
  assert.equal(leaders.length, 12);
  assert.equal(leaders[0].name, 'Jan Smuts');
  assert.equal(leaders.at(-1).name, 'Cyril Ramaphosa');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.isActing).length, 1);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('South Africa distinguishes the premiership, executive presidency, and democratic presidency', () => {
  const botha = leaders.find((leader) => leader.id === 'za-botha-1978');
  const mandela = leaders.find((leader) => leader.id === 'za-mandela-1994');
  assert.match(botha.notes, /executive state president/i);
  assert.equal(mandela.office, 'President');
});

test('South Africa can be audited from the full executive history', () => {
  const target = leaders.find((leader) => leader.id === 'za-ramaphosa-2018');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'dog');
  assert.equal(audit.blind.top3.length, 3);
});
