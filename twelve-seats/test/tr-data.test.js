import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';

const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/turkey.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/turkey.json', import.meta.url)));

test('Turkey contains every effective executive tenure since 1945', () => {
  assert.equal(leaders.length, 35);
  assert.equal(leaders[0].name, 'Şükrü Saracoğlu');
  assert.equal(leaders.at(-1).name, 'Recep Tayyip Erdoğan');
  assert.equal(leaders.at(-1).isCurrent, true);
  assert.equal(leaders.filter((leader) => leader.name === 'Süleyman Demirel').length, 5);
  assert.equal(leaders.filter((leader) => leader.name === 'Bülent Ecevit').length, 4);
  assert.equal(leaders.filter((leader) => leader.name === 'Mesut Yılmaz').length, 3);
  assert.equal(leaders.filter((leader) => leader.name === 'Recep Tayyip Erdoğan').length, 2);
  assert.equal(leaders.filter((leader) => leader.isActing).length, 3);
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 2, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('Turkey distinguishes the prime ministerial era from the executive presidency', () => {
  const erdoganPm = leaders.find((leader) => leader.id === 'tr-erdogan-2003');
  const erdoganPresident = leaders.find((leader) => leader.id === 'tr-erdogan-2018');
  assert.equal(erdoganPm.office, 'Prime Minister');
  assert.equal(erdoganPresident.office, 'President');
});

test('Turkey can be audited from the full executive history', () => {
  const target = leaders.find((leader) => leader.id === 'tr-erdogan-2018');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'dog');
  assert.equal(audit.blind.top3.length, 3);
});
