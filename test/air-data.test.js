import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCnemcStations,
  parsePm25,
  selectRepresentativeStations,
  summarizeStations
} from '../server/air-data.js';

test('parsePm25 handles supported public API values', () => {
  assert.equal(parsePm25('<3'), 2);
  assert.equal(parsePm25('28'), 28);
  assert.equal(parsePm25(14.5), 14.5);
  assert.equal(parsePm25('/'), null);
  assert.equal(parsePm25('NA'), null);
  assert.equal(parsePm25(''), null);
});

test('summarizeStations computes finite aggregate values', () => {
  const result = summarizeStations([
    { id: 'a', pm25: 10, pm25_24h: 8 },
    { id: 'b', pm25: 30, pm25_24h: 20 },
    { id: 'c', pm25: 20, pm25_24h: 25 },
    { id: 'invalid', pm25: Number.NaN, pm25_24h: null }
  ]);

  assert.equal(result.meanPm25, 20);
  assert.equal(result.trend, 2);
  assert.equal(result.stationCount, 3);
  assert.ok(result.spread >= 0 && result.spread <= 1);
});

test('empty station arrays do not create NaN', () => {
  const result = summarizeStations([]);
  assert.deepEqual(
    { meanPm25: result.meanPm25, trend: result.trend, spread: result.spread },
    { meanPm25: 0, trend: 0, spread: 0 }
  );
});

test('normalization filters unusable rows and keeps coordinates', () => {
  const rows = [
    { Area: '北京市', PositionName: '东四', PM2_5: '30', PM2_5_24h: '18', AQI: '50', Latitude: '39.9', Longitude: '116.4' },
    { Area: '北京市', PositionName: '无效', PM2_5: '/', Latitude: '39.9', Longitude: '116.4' }
  ];
  const stations = normalizeCnemcStations(rows);
  assert.equal(stations.length, 1);
  assert.equal(stations[0].id, '北京市-东四');
  assert.equal(stations[0].mean, undefined);
});

test('representative selection returns one median-like station per city', () => {
  const rows = [
    { Area: '甲市', PositionName: '低', PM2_5: '10', Latitude: '30', Longitude: '110' },
    { Area: '甲市', PositionName: '中', PM2_5: '20', Latitude: '30', Longitude: '110' },
    { Area: '甲市', PositionName: '高', PM2_5: '80', Latitude: '30', Longitude: '110' },
    { Area: '乙市', PositionName: '唯一', PM2_5: '12', Latitude: '31', Longitude: '111' }
  ];
  const stations = selectRepresentativeStations(rows);
  assert.equal(stations.length, 2);
  assert.equal(stations.find((station) => station.city === '甲市').name, '中');
});
