import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/brazil.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/brazil.json', import.meta.url)));

test('Brazil contains every presidential tenure since 1945', () => {
  assert.equal(leaders.length, 26);
  assert.equal(leaders[0].name, 'Getúlio Vargas');
  assert.equal(leaders.at(-1).name, 'Luiz Inácio Lula da Silva');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.name === 'Luiz Inácio Lula da Silva').length, 2);
  assert.equal(leaders.filter((leader) => leader.name === 'Getúlio Vargas').length, 2);
  assert.equal(leaders.filter((leader) => leader.name === 'Ranieri Mazzilli').length, 2);
  assert.equal(leaders.filter((leader) => leader.isActing).length, 5);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Brazil documents the 1969 military junta as an interregnum', () => {
  const costa = leaders.find((leader) => leader.id === 'br-costa-silva-1967');
  assert.match(costa.notes, /military junta/i);
});

test('Brazil can be audited from the full presidential history', () => {
  const target = leaders.find((leader) => leader.id === 'br-lula-2023');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'rabbit');
  assert.equal(audit.blind.top3.length, 3);
});
