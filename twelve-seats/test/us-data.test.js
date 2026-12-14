import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { calculateBirthSign, calculateTermSign } from '../public/core/zodiac.js';
const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/us.json', import.meta.url)));
const events = JSON.parse(await readFile(new URL('../public/data/events/us.json', import.meta.url)));
const prologue = JSON.parse(await readFile(new URL('../public/data/prologue.json', import.meta.url)));
test('the US timeline contains every president from Truman through the current term', () => {
  assert.equal(leaders.length, 15);
  assert.equal(leaders[0].name, 'Harry S. Truman');
  assert.equal(leaders.at(-1).name, 'Donald Trump');
  assert.equal(leaders.at(-1).isCurrent, true);
});
test('Nixon is the prologue boundary case', () => {
  const nixon = leaders.find((leader) => leader.id === 'us-nixon-1969');
  assert.equal(prologue.termId, nixon.id);
  assert.deepEqual(calculateBirthSign(nixon.birthDate), { primary: 'rat', alternate: 'ox', confidence: 'boundary', convention: 'lunar-new-year' });
  assert.deepEqual(calculateTermSign(nixon.startDate), { sign: 'rooster', convention: 'gregorian-year' });
});
test('Nixon events include pre-term and term evidence', () => {
  const nixonEvents = events.filter((event) => event.termId === 'us-nixon-1969');
  assert.ok(nixonEvents.some((event) => event.phase === 'pre-term'));
  assert.ok(nixonEvents.some((event) => event.phase === 'term'));
  assert.ok(nixonEvents.every((event) => Array.isArray(event.modelTags) && event.modelTags.length > 0));
  assert.equal(prologue.evidence.length, 3);
});

test('every US term has at least three curated events and a reading', () => {
  for (const leader of leaders) {
    const termEvents = events.filter((event) => event.termId === leader.id && event.phase === 'term');
    assert.ok(termEvents.length >= 3, leader.id);
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});
