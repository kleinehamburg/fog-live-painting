import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/south-korea.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/south-korea.json', import.meta.url)));

test('South Korea contains every presidential and acting tenure since 1948', () => {
  assert.equal(leaders.length, 27);
  assert.equal(leaders[0].name, 'Syngman Rhee');
  assert.equal(leaders.at(-1).name, 'Lee Jae-myung');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.name === 'Heo Jeong').length, 2);
  assert.equal(leaders.filter((leader) => leader.name === 'Park Chung Hee').length, 2);
  assert.equal(leaders.filter((leader) => leader.name === 'Roh Moo-hyun').length, 2);
  assert.equal(leaders.filter((leader) => leader.name === 'Han Duck-soo').length, 2);
  assert.equal(leaders.filter((leader) => leader.isActing).length, 12);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('South Korea documents the parliamentary Second Republic', () => {
  const yun = leaders.find((leader) => leader.id === 'kr-yun-1960');
  assert.match(yun.notes, /parliamentary Second Republic/i);
});

test('South Korea can be audited from the full presidential history', () => {
  const target = leaders.find((leader) => leader.id === 'kr-lee-jae-myung-2025');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'snake');
  assert.equal(audit.blind.top3.length, 3);
});
