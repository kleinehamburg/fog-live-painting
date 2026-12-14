import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildComparisonArc, clampMapView, getMapCountryState, panMapView, zoomMapView } from '../public/ui/map.js';
const paths = JSON.parse(await readFile(new URL('../public/data/map-paths.json', import.meta.url)));
const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url)));
test('map country states separate active, pending, and inert countries', () => {
  assert.equal(getMapCountryState('USA', countries), 'active');
  assert.equal(getMapCountryState('GBR', countries), 'active');
  assert.equal(getMapCountryState('FRA', countries), 'active');
  assert.equal(getMapCountryState('RUS', countries), 'active');
  assert.equal(getMapCountryState('CHN', countries), 'pending');
  assert.equal(getMapCountryState('DEU', countries), 'active');
  assert.equal(getMapCountryState('JPN', countries), 'active');
  assert.equal(getMapCountryState('IND', countries), 'active');
  assert.equal(getMapCountryState('CAN', countries), 'active');
  assert.equal(getMapCountryState('AUS', countries), 'active');
  assert.equal(getMapCountryState('ITA', countries), 'active');
  assert.equal(getMapCountryState('BRA', countries), 'active');
  assert.equal(getMapCountryState('MEX', countries), 'active');
  assert.equal(getMapCountryState('ARG', countries), 'active');
  assert.equal(getMapCountryState('KOR', countries), 'active');
  assert.equal(getMapCountryState('IDN', countries), 'active');
  assert.equal(getMapCountryState('TUR', countries), 'active');
  assert.equal(getMapCountryState('SAU', countries), 'active');
  assert.equal(getMapCountryState('ZAF', countries), 'active');
  assert.equal(getMapCountryState('EUR', countries), 'active');
  assert.equal(getMapCountryState('AFU', countries), 'active');
  assert.equal(getMapCountryState('NOR', countries), 'inert');
});
test('China is pending and unavailable on the map', () => {
  const china = countries.find((country) => country.id === 'chn');
  assert.equal(china.status, 'pending');
  assert.equal(china.availability, 'unavailable');
  assert.equal(getMapCountryState('CHN', countries), 'pending');
});

test('map data uses a 16:9 viewBox and includes every G20 outline', () => {
  assert.equal(paths.viewBox, '0 0 1920 1080');
  assert.ok(paths.countries.length >= 20);
  assert.ok(paths.countries.every((country) => country.path.startsWith('M')));
  const mapped = new Set(paths.countries.map((country) => country.iso3));
  for (const country of countries) assert.ok(mapped.has(country.iso3), country.iso3);
});

test('map view clamps, zooms around a point, and pans within bounds', () => {
  assert.deepEqual(clampMapView({ scale: 0.5, tx: 100, ty: 100 }), { scale: 1, tx: 0, ty: 0 });
  assert.deepEqual(zoomMapView({ scale: 1, tx: 0, ty: 0 }, 2, { x: 960, y: 540 }), { scale: 2, tx: -960, ty: -540 });
  assert.deepEqual(zoomMapView({ scale: 8, tx: 0, ty: 0 }, 2, { x: 0, y: 0 }), { scale: 8, tx: 0, ty: 0 });
  assert.deepEqual(panMapView({ scale: 2, tx: -100, ty: -100 }, -5000, -5000), { scale: 2, tx: -1920, ty: -1080 });
});

test('Taiwan geometry is merged into China without a nine-dash overlay', () => {
  const china = paths.countries.find((country) => country.iso3 === 'CHN');
  assert.deepEqual(china.mergedIso3, ['TWN']);
  assert.equal(paths.countries.some((country) => country.iso3 === 'TWN'), false);
  assert.equal(china.nineDashPath, undefined);
});

test('the comparison arc connects both country centers', () => {
  const arc = buildComparisonArc({ x: 100, y: 200 }, { x: 500, y: 300 });
  assert.match(arc.d, /^M100\.00,200\.00 Q/);
  assert.match(arc.d, /500\.00,300\.00$/);
  assert.ok(Number(arc.label.x) > 100 && Number(arc.label.x) < 500);
  assert.ok(Number(arc.label.y) < 300);
});

test('institutional seats expose map hotspots', () => {
  const eu = paths.countries.find((country) => country.iso3 === 'EUR');
  const au = paths.countries.find((country) => country.iso3 === 'AFU');
  assert.equal(eu.kind, 'institution');
  assert.equal(au.kind, 'institution');
  assert.match(eu.path, /^M/);
  assert.match(au.path, /^M/);
  assert.equal(eu.capital.name, 'Brussels');
  assert.equal(au.capital.name, 'Addis Ababa');
});

test('the active archives expose projected capital coordinates', () => {
  const expected = {
    USA: 'Washington, D.C.',
    GBR: 'London',
    FRA: 'Paris',
    RUS: 'Moscow',
    CHN: 'Beijing',
    CAN: 'Ottawa',
    DEU: 'Berlin',
    JPN: 'Tokyo',
    IND: 'New Delhi',
    AUS: 'Canberra',
    ITA: 'Rome',
    BRA: 'Brasília',
    MEX: 'Mexico City',
    ARG: 'Buenos Aires',
    KOR: 'Seoul',
    IDN: 'Jakarta',
    TUR: 'Ankara',
    SAU: 'Riyadh',
    ZAF: 'Pretoria',
    EUR: 'Brussels',
    AFU: 'Addis Ababa'
  };
  for (const [iso3, name] of Object.entries(expected)) {
    const country = paths.countries.find((item) => item.iso3 === iso3);
    assert.equal(country.capital.name, name);
    assert.ok(country.capital.x > 0 && country.capital.x < 1920);
    assert.ok(country.capital.y > 0 && country.capital.y < 1080);
  }
});
