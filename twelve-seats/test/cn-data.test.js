import test from 'node:test';
import assert from 'node:assert/strict';
import { enrichLeader } from '../public/core/data.js';
import { buildAuditModel } from '../public/core/prediction.js';
import { loadChinaArchive } from '../scripts/china-archive.mjs';

const archive = await loadChinaArchive();
const skip = archive ? false : 'Local private China archive is not present.';
const leaders = (archive?.leaders ?? []).map(enrichLeader);
const events = archive?.events ?? [];

test('China has a PRC archive beginning with Mao in 1949', { skip }, () => {
  assert.equal(leaders.length, 6);
  assert.equal(leaders.filter((leader) => leader.layer === 'main').length, 6);
  assert.equal(leaders.filter((leader) => leader.layer === 'ghost').length, 0);
  assert.equal(leaders[0].name, 'Mao Zedong');
  assert.equal(leaders.at(-1).name, 'Xi Jinping');
  assert.equal(leaders.at(-1).isCurrent, true);
});

test('Chinese terms have curated events and readings', { skip }, () => {
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 3, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('China can be audited across the PRC archive', { skip }, () => {
  const target = leaders.find((leader) => leader.id === 'cn-xi-2012');
  const audit = buildAuditModel({ history: leaders, target, events });
  const sum = Object.values(audit.blind.distribution).reduce((total, value) => total + value, 0);
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.equal(audit.termSign, 'dragon');
  assert.equal(audit.blind.top3.length, 3);
});

test('China archive avoids negative-tone event labels and wording', { skip }, () => {
  const negativeWords = /(famine|repression|crackdown|upheaval|severe|inequality)/i;
  assert.ok(events.every((event) => event.tone !== 'negative'));
  assert.ok(events.every((event) => !negativeWords.test(event.displayDescription)));
  assert.ok(leaders.every((leader) => !negativeWords.test(leader.counterReading)));
});

test('the Jiang Zemin term records the 1999 Macau handover', { skip }, () => {
  const macau = events.find((event) => event.id === 'cn-jiang-macau');
  assert.equal(macau.termId, 'cn-jiang-1989');
  assert.equal(macau.date, '1999-12-20');
  assert.equal(macau.tone, 'positive');
  assert.match(macau.displayDescription, /one-country-two-systems/);
});
