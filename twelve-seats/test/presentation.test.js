import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enrichLeader } from '../public/core/data.js';
import { buildDossierModel, buildPrologueViewModel, formatTerm } from '../public/core/presentation.js';
import { loadChinaArchive } from '../scripts/china-archive.mjs';
const leaders = JSON.parse(await readFile(new URL('../public/data/leaders/us.json', import.meta.url))).map(enrichLeader);
const events = JSON.parse(await readFile(new URL('../public/data/events/us.json', import.meta.url)));
const prologue = JSON.parse(await readFile(new URL('../public/data/prologue.json', import.meta.url)));
const zodiac = JSON.parse(await readFile(new URL('../public/data/zodiac.json', import.meta.url)));
const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url)));
const usa = countries.find((country) => country.id === 'usa');
const ukLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/uk.json', import.meta.url))).map(enrichLeader);
const ukEvents = JSON.parse(await readFile(new URL('../public/data/events/uk.json', import.meta.url)));
const uk = countries.find((country) => country.id === 'gbr');
const frLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/france.json', import.meta.url))).map(enrichLeader);
const frEvents = JSON.parse(await readFile(new URL('../public/data/events/france.json', import.meta.url)));
const fra = countries.find((country) => country.id === 'fra');
const ruLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/russia.json', import.meta.url))).map(enrichLeader);
const ruEvents = JSON.parse(await readFile(new URL('../public/data/events/russia.json', import.meta.url)));
const rus = countries.find((country) => country.id === 'rus');
const chinaArchive = await loadChinaArchive();
const cnSkip = chinaArchive ? false : 'Local private China archive is not present.';
const cnLeaders = (chinaArchive?.leaders ?? []).map(enrichLeader);
const cnEvents = chinaArchive?.events ?? [];
const chn = countries.find((country) => country.id === 'chn');
const deLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/germany.json', import.meta.url))).map(enrichLeader);
const deEvents = JSON.parse(await readFile(new URL('../public/data/events/germany.json', import.meta.url)));
const deu = countries.find((country) => country.id === 'deu');
const jpLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/japan.json', import.meta.url))).map(enrichLeader);
const jpEvents = JSON.parse(await readFile(new URL('../public/data/events/japan.json', import.meta.url)));
const jpn = countries.find((country) => country.id === 'jpn');
const inLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/india.json', import.meta.url))).map(enrichLeader);
const inEvents = JSON.parse(await readFile(new URL('../public/data/events/india.json', import.meta.url)));
const ind = countries.find((country) => country.id === 'ind');
const caLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/canada.json', import.meta.url))).map(enrichLeader);
const caEvents = JSON.parse(await readFile(new URL('../public/data/events/canada.json', import.meta.url)));
const can = countries.find((country) => country.id === 'can');
const auLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/australia.json', import.meta.url))).map(enrichLeader);
const auEvents = JSON.parse(await readFile(new URL('../public/data/events/australia.json', import.meta.url)));
const aus = countries.find((country) => country.id === 'aus');
const itLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/italy.json', import.meta.url))).map(enrichLeader);
const itEvents = JSON.parse(await readFile(new URL('../public/data/events/italy.json', import.meta.url)));
const ita = countries.find((country) => country.id === 'ita');
const brLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/brazil.json', import.meta.url))).map(enrichLeader);
const brEvents = JSON.parse(await readFile(new URL('../public/data/events/brazil.json', import.meta.url)));
const bra = countries.find((country) => country.id === 'bra');
const mxLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/mexico.json', import.meta.url))).map(enrichLeader);
const mxEvents = JSON.parse(await readFile(new URL('../public/data/events/mexico.json', import.meta.url)));
const mex = countries.find((country) => country.id === 'mex');
const arLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/argentina.json', import.meta.url))).map(enrichLeader);
const arEvents = JSON.parse(await readFile(new URL('../public/data/events/argentina.json', import.meta.url)));
const arg = countries.find((country) => country.id === 'arg');
const krLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/south-korea.json', import.meta.url))).map(enrichLeader);
const krEvents = JSON.parse(await readFile(new URL('../public/data/events/south-korea.json', import.meta.url)));
const kor = countries.find((country) => country.id === 'kor');
const idLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/indonesia.json', import.meta.url))).map(enrichLeader);
const idEvents = JSON.parse(await readFile(new URL('../public/data/events/indonesia.json', import.meta.url)));
const idn = countries.find((country) => country.id === 'idn');
const trLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/turkey.json', import.meta.url))).map(enrichLeader);
const trEvents = JSON.parse(await readFile(new URL('../public/data/events/turkey.json', import.meta.url)));
const tur = countries.find((country) => country.id === 'tur');
const saLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/saudi-arabia.json', import.meta.url))).map(enrichLeader);
const saEvents = JSON.parse(await readFile(new URL('../public/data/events/saudi-arabia.json', import.meta.url)));
const sau = countries.find((country) => country.id === 'sau');
const zaLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/south-africa.json', import.meta.url))).map(enrichLeader);
const zaEvents = JSON.parse(await readFile(new URL('../public/data/events/south-africa.json', import.meta.url)));
const zaf = countries.find((country) => country.id === 'zaf');
const euLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/eu.json', import.meta.url))).map(enrichLeader);
const euEvents = JSON.parse(await readFile(new URL('../public/data/events/eu.json', import.meta.url)));
const eu = countries.find((country) => country.id === 'eu');
const auUnionLeaders = JSON.parse(await readFile(new URL('../public/data/leaders/au.json', import.meta.url))).map(enrichLeader);
const auUnionEvents = JSON.parse(await readFile(new URL('../public/data/events/au.json', import.meta.url)));
const auUnion = countries.find((country) => country.id === 'au');

test('the prologue view model exposes the Nixon boundary case', () => {
  const model = buildPrologueViewModel({ leaders, events, prologue, zodiac });
  assert.equal(model.countryName, 'United States');
  assert.equal(model.termLabel, '1969-1974');
  assert.equal(model.leaderName, 'Richard Nixon');
  assert.equal(model.birthSign, 'rat');
  assert.equal(model.alternateBirthSign, 'ox');
  assert.equal(model.birthSignConfidence, 'boundary');
  assert.equal(model.termSign, 'rooster');
  assert.equal(model.relation, 'neutral');
  assert.equal(model.alternateRelation, 'harmony');
  assert.equal(model.signs.length, 12);
  assert.equal(model.evidence.length, 3);
});

test('formatTerm handles current and completed terms', () => {
  assert.equal(formatTerm({ startDate: '1969-01-20', endDate: '1974-08-09' }), '1969-1974');
  assert.equal(formatTerm({ startDate: '2025-01-20', endDate: null }), '2025-PRESENT');
});

test('the US dossier has a complete Nixon term and four weather axes', () => {
  const model = buildDossierModel({ country: usa, leaders, events, selectedTermId: 'us-nixon-1969' });
  assert.equal(model.terms.length, 15);
  assert.equal(model.selectedTerm.id, 'us-nixon-1969');
  assert.equal(model.selectedTerm.label, '1969-1974');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.axes.length, 4);
  assert.ok(model.axes.every((axis) => axis.events.length > 0));
});

test('all fifteen US terms are curated', () => {
  const model = buildDossierModel({ country: usa, leaders, events, selectedTermId: 'us-obama-2009' });
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.terms.length, 15);
  assert.ok(model.terms.every((term) => term.hasEvidence));
});

test('each US term carries a record, zodiac reading, and counter-reading', () => {
  for (const leader of leaders) {
    assert.ok(leader.recordSummary, leader.id);
    assert.ok(leader.zodiacReading, leader.id);
    assert.ok(leader.counterReading, leader.id);
  }
});

test('the UK dossier supports a completed Conservative term', () => {
  const model = buildDossierModel({ country: uk, leaders: ukLeaders, events: ukEvents, selectedTermId: 'uk-thatcher-1979' });
  assert.equal(model.country.name, 'United Kingdom');
  assert.equal(model.terms.length, 20);
  assert.equal(model.selectedTerm.name, 'Margaret Thatcher');
  assert.equal(model.selectedTerm.label, '1979-1990');
  assert.equal(model.evidenceStatus, 'complete');
  assert.ok(model.selectedTerm.recordSummary);
  assert.ok(model.selectedTerm.zodiacReading);
  assert.ok(model.selectedTerm.counterReading);
});

test('France defaults to the Fifth Republic and can reveal its ghost layer', () => {
  const main = buildDossierModel({ country: fra, leaders: frLeaders, events: frEvents, selectedTermId: 'fr-macron-2017', showGhost: false });
  assert.equal(main.terms.length, 10);
  assert.equal(main.hasGhost, true);
  assert.equal(main.coverage.mainTotal, 10);
  assert.equal(main.coverage.ghostTotal, 25);
  assert.equal(main.selectedTerm.name, 'Emmanuel Macron');

  const expanded = buildDossierModel({ country: fra, leaders: frLeaders, events: frEvents, selectedTermId: 'fr-degaulle-1945', showGhost: true });
  assert.equal(expanded.terms.length, 35);
  assert.equal(expanded.selectedTerm.layer, 'ghost');
  assert.equal(expanded.evidenceStatus, 'complete');
});

test('Russia defaults to the Russian Federation and reveals the USSR layer', () => {
  const main = buildDossierModel({ country: rus, leaders: ruLeaders, events: ruEvents, selectedTermId: 'ru-putin-2012', showGhost: false });
  assert.equal(main.terms.length, 4);
  assert.equal(main.hasGhost, true);
  assert.equal(main.coverage.mainTotal, 4);
  assert.equal(main.coverage.ghostTotal, 7);
  assert.equal(main.selectedTerm.name, 'Vladimir Putin');

  const expanded = buildDossierModel({ country: rus, leaders: ruLeaders, events: ruEvents, selectedTermId: 'ru-stalin-1945', showGhost: true });
  assert.equal(expanded.terms.length, 11);
  assert.equal(expanded.selectedTerm.layer, 'ghost');
  assert.equal(expanded.evidenceStatus, 'complete');
});

test('China starts with Mao in 1949 and has no ROC ghost layer', { skip: cnSkip }, () => {
  const model = buildDossierModel({ country: chn, leaders: cnLeaders, events: cnEvents, selectedTermId: 'cn-xi-2012', showGhost: false });
  assert.equal(model.terms.length, 6);
  assert.equal(model.hasGhost, false);
  assert.equal(model.coverage.mainTotal, 6);
  assert.equal(model.coverage.ghostTotal, 0);
  assert.equal(model.terms[0].name, 'Mao Zedong');
  assert.equal(model.selectedTerm.name, 'Xi Jinping');
});

test('Germany exposes a complete chancellor archive', () => {
  const model = buildDossierModel({ country: deu, leaders: deLeaders, events: deEvents, selectedTermId: 'de-merkel-2005', showGhost: false });
  assert.equal(model.terms.length, 10);
  assert.equal(model.selectedTerm.name, 'Angela Merkel');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
  assert.ok(model.selectedTerm.recordSummary);
});

test('Japan exposes the full prime ministerial timeline', () => {
  const model = buildDossierModel({ country: jpn, leaders: jpLeaders, events: jpEvents, selectedTermId: 'jp-takaichi-2025', showGhost: false });
  assert.equal(model.terms.length, 41);
  assert.equal(model.selectedTerm.name, 'Sanae Takaichi');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('India exposes the full prime ministerial timeline', () => {
  const model = buildDossierModel({ country: ind, leaders: inLeaders, events: inEvents, selectedTermId: 'in-modi-2014', showGhost: false });
  assert.equal(model.terms.length, 18);
  assert.equal(model.selectedTerm.name, 'Narendra Modi');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Canada exposes the full prime ministerial timeline', () => {
  const model = buildDossierModel({ country: can, leaders: caLeaders, events: caEvents, selectedTermId: 'ca-carney-2025', showGhost: false });
  assert.equal(model.terms.length, 15);
  assert.equal(model.selectedTerm.name, 'Mark Carney');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Australia exposes the full prime ministerial timeline', () => {
  const model = buildDossierModel({ country: aus, leaders: auLeaders, events: auEvents, selectedTermId: 'au-albanese-2022', showGhost: false });
  assert.equal(model.terms.length, 20);
  assert.equal(model.selectedTerm.name, 'Anthony Albanese');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Italy exposes the full prime ministerial timeline', () => {
  const model = buildDossierModel({ country: ita, leaders: itLeaders, events: itEvents, selectedTermId: 'it-meloni-2022', showGhost: false });
  assert.equal(model.terms.length, 46);
  assert.equal(model.selectedTerm.name, 'Giorgia Meloni');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Brazil exposes the full presidential timeline', () => {
  const model = buildDossierModel({ country: bra, leaders: brLeaders, events: brEvents, selectedTermId: 'br-lula-2023', showGhost: false });
  assert.equal(model.terms.length, 26);
  assert.equal(model.selectedTerm.name, 'Luiz Inácio Lula da Silva');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Mexico exposes the full presidential timeline', () => {
  const model = buildDossierModel({ country: mex, leaders: mxLeaders, events: mxEvents, selectedTermId: 'mx-sheinbaum-2024', showGhost: false });
  assert.equal(model.terms.length, 15);
  assert.equal(model.selectedTerm.name, 'Claudia Sheinbaum');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Argentina exposes the full presidential timeline', () => {
  const model = buildDossierModel({ country: arg, leaders: arLeaders, events: arEvents, selectedTermId: 'ar-milei-2023', showGhost: false });
  assert.equal(model.terms.length, 33);
  assert.equal(model.selectedTerm.name, 'Javier Milei');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('South Korea exposes the full presidential and acting timeline', () => {
  const model = buildDossierModel({ country: kor, leaders: krLeaders, events: krEvents, selectedTermId: 'kr-lee-jae-myung-2025', showGhost: false });
  assert.equal(model.terms.length, 27);
  assert.equal(model.selectedTerm.name, 'Lee Jae-myung');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Indonesia exposes the full presidential timeline', () => {
  const model = buildDossierModel({ country: idn, leaders: idLeaders, events: idEvents, selectedTermId: 'id-prabowo-2024', showGhost: false });
  assert.equal(model.terms.length, 9);
  assert.equal(model.selectedTerm.name, 'Prabowo Subianto');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Turkey exposes the full prime ministerial and presidential timeline', () => {
  const model = buildDossierModel({ country: tur, leaders: trLeaders, events: trEvents, selectedTermId: 'tr-erdogan-2018', showGhost: false });
  assert.equal(model.terms.length, 35);
  assert.equal(model.selectedTerm.name, 'Recep Tayyip Erdoğan');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('Saudi Arabia exposes the full executive timeline', () => {
  const model = buildDossierModel({ country: sau, leaders: saLeaders, events: saEvents, selectedTermId: 'sa-mbs-2022', showGhost: false });
  assert.equal(model.terms.length, 8);
  assert.equal(model.selectedTerm.name, 'Mohammed bin Salman');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('South Africa exposes the full executive timeline', () => {
  const model = buildDossierModel({ country: zaf, leaders: zaLeaders, events: zaEvents, selectedTermId: 'za-ramaphosa-2018', showGhost: false });
  assert.equal(model.terms.length, 12);
  assert.equal(model.selectedTerm.name, 'Cyril Ramaphosa');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('the European Union exposes its Commission timeline', () => {
  const model = buildDossierModel({ country: eu, leaders: euLeaders, events: euEvents, selectedTermId: 'eu-von-der-leyen-2019', showGhost: false });
  assert.equal(model.terms.length, 14);
  assert.equal(model.selectedTerm.name, 'Ursula von der Leyen');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});

test('the African Union exposes its Commission timeline', () => {
  const model = buildDossierModel({ country: auUnion, leaders: auUnionLeaders, events: auUnionEvents, selectedTermId: 'au-youssouf-2025', showGhost: false });
  assert.equal(model.terms.length, 6);
  assert.equal(model.selectedTerm.name, 'Mahamoud Ali Youssouf');
  assert.equal(model.evidenceStatus, 'complete');
  assert.equal(model.hasGhost, false);
});
