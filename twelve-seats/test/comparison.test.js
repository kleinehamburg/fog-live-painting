import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildComparison, buildLeaderPairs } from '../public/core/comparison.js';
import { loadChinaArchive } from '../scripts/china-archive.mjs';

const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url)));
const publicDiplomatic = JSON.parse(await readFile(new URL('../public/data/diplomatic.json', import.meta.url)));
const chinaArchive = await loadChinaArchive();
const chinaSkip = chinaArchive ? false : 'Local private China archive is not present.';
const diplomatic = [...publicDiplomatic, ...(chinaArchive?.diplomatic ?? [])];
const p5 = ['usa', 'gbr', 'fra', 'rus', ...(chinaArchive ? ['chn'] : [])];
const loadLeaders = async (name) => JSON.parse(await readFile(new URL(`../public/data/leaders/${name}.json`, import.meta.url))).map(enrichLeader);
const archives = {
  usa: { country: countries.find((country) => country.id === 'usa'), leaders: await loadLeaders('us') },
  gbr: { country: countries.find((country) => country.id === 'gbr'), leaders: await loadLeaders('uk') },
  fra: { country: countries.find((country) => country.id === 'fra'), leaders: await loadLeaders('france') },
  rus: { country: countries.find((country) => country.id === 'rus'), leaders: await loadLeaders('russia') },
  ...(chinaArchive ? { chn: { country: countries.find((country) => country.id === 'chn'), leaders: chinaArchive.leaders.map(enrichLeader) } } : {})
};

test('leader pairs are ordered and expose zodiac relations', { skip: chinaSkip }, () => {
  const pairs = buildLeaderPairs(archives.usa.leaders, archives.chn.leaders);
  assert.ok(pairs.length > 0);
  assert.ok(pairs.every((pair) => ['harmony', 'clash', 'neutral', 'mixed'].includes(pair.relation)));
  assert.deepEqual(pairs.map((pair) => pair.start), [...pairs.map((pair) => pair.start)].sort());
});

test('US-China comparison includes diplomatic record attached to leader pairs', { skip: chinaSkip }, () => {
  const result = buildComparison({ countryA: archives.usa.country, countryB: archives.chn.country, leadersA: archives.usa.leaders, leadersB: archives.chn.leaders, diplomaticEvents: diplomatic });
  assert.ok(result.pairs.length > 0);
  assert.equal(result.events.length, 4);
  assert.ok(result.events.every((event) => event.date));
  assert.ok(result.events.some((event) => event.relation));
  assert.equal(Object.values(result.relationCounts).reduce((total, value) => total + value, 0), result.pairs.length);
});

test('every active P5 pair has at least two diplomatic events', () => {
  const active = p5.filter((id) => countries.find((country) => country.id === id)?.status === 'active');
  const key = (a, b) => [a, b].sort().join('|');
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key(active[i], active[j])).length;
      assert.ok(count >= 2, `${active[i]}-${active[j]}`);
    }
  }
});

test('Canada has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('can', other)).length;
    assert.ok(count >= 1, `can-${other}`);
  }
});

test('Australia has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('aus', other)).length;
    assert.ok(count >= 1, `aus-${other}`);
  }
});

test('Italy has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('ita', other)).length;
    assert.ok(count >= 1, `ita-${other}`);
  }
});

test('Brazil has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('bra', other)).length;
    assert.ok(count >= 1, `bra-${other}`);
  }
});

test('Mexico has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('mex', other)).length;
    assert.ok(count >= 1, `mex-${other}`);
  }
});

test('Argentina has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('arg', other)).length;
    assert.ok(count >= 1, `arg-${other}`);
  }
});

test('South Korea has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('kor', other)).length;
    assert.ok(count >= 1, `kor-${other}`);
  }
});

test('Indonesia has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('idn', other)).length;
    assert.ok(count >= 1, `idn-${other}`);
  }
});

test('Turkey has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('tur', other)).length;
    assert.ok(count >= 1, `tur-${other}`);
  }
});

test('Saudi Arabia has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('sau', other)).length;
    assert.ok(count >= 1, `sau-${other}`);
  }
});

test('South Africa has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('zaf', other)).length;
    assert.ok(count >= 1, `zaf-${other}`);
  }
});

test('the European Union has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('eu', other)).length;
    assert.ok(count >= 1, `eu-${other}`);
  }
});

test('the African Union has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('au', other)).length;
    assert.ok(count >= 1, `au-${other}`);
  }
});

test('India has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('ind', other)).length;
    assert.ok(count >= 1, `ind-${other}`);
  }
});

test('Japan has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('jpn', other)).length;
    assert.ok(count >= 1, `jpn-${other}`);
  }
});

test('Germany has comparison events with each P5 country', () => {
  const key = (a, b) => [a, b].sort().join('|');
  for (const other of p5) {
    const count = diplomatic.filter((event) => key(event.countryA, event.countryB) === key('deu', other)).length;
    assert.ok(count >= 1, `deu-${other}`);
  }
});
