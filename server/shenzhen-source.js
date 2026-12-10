import { parseNumber, parsePm25 } from './air-data.js';
import { fetchJson } from './cnemc-source.js';

export const SHENZHEN_ENDPOINT =
  'https://opendata.sz.gov.cn/api/1041811222/1/service.xhtml';

function extractRows(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];

  for (const key of ['data', 'rows', 'records', 'list', 'result']) {
    if (Array.isArray(payload[key])) return payload[key];
    if (payload[key] && typeof payload[key] === 'object') {
      const nested = extractRows(payload[key]);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

function pick(row, ...keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key];
    }
  }
  return null;
}

export function createShenzhenSource({
  appKey,
  endpoint = SHENZHEN_ENDPOINT,
  fetchJson: requestJson = fetchJson,
  now = () => new Date()
} = {}) {
  if (!appKey) throw new TypeError('SZ_APP_KEY is required');

  async function fetchSnapshot() {
    const separator = endpoint.includes('?') ? '&' : '?';
    const url = `${endpoint}${separator}page=1&rows=2000&appKey=${encodeURIComponent(appKey)}`;
    const payload = await requestJson(url);
    const rows = extractRows(payload);
    const stations = rows.flatMap((row, index) => {
      const pm25 = parsePm25(pick(row, 'pm25_hour', 'pm25_day', 'PM2_5', 'pm25'));
      if (pm25 === null) return [];

      const name = String(pick(row, 'station_name', 'point_name', 'monitor_point', 'name') || `站点${index + 1}`);
      const ring = (index % 12) / 12 * Math.PI * 2;
      const radius = 0.035 + (index % 5) * 0.014;
      const lat = parseNumber(pick(row, 'latitude', 'lat')) ?? 22.5431 + Math.sin(ring) * radius;
      const lon = parseNumber(pick(row, 'longitude', 'lon', 'lng')) ?? 114.0579 + Math.cos(ring) * radius;

      return [{
        id: `深圳-${name}`,
        city: '深圳市',
        name,
        lat,
        lon,
        pm25,
        pm25_24h: parsePm25(pick(row, 'pm25_day', 'PM2_5_24h')),
        aqi: parseNumber(pick(row, 'aqi', 'AQI')),
        observedAt: pick(row, 'time_point', 'update_time', 'time') || now().toISOString()
      }];
    });

    return {
      source: 'SZ OPEN DATA',
      observedAt: now().toISOString(),
      fetchedAt: now().toISOString(),
      cityCoverage: 1,
      meanAqi: stations.length
        ? Math.round(stations.reduce((sum, station) => sum + (station.aqi || 0), 0) / stations.length)
        : 0,
      stations
    };
  }

  return { fetchSnapshot };
}
