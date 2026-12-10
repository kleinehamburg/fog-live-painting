import { createDemoData } from './demo-data.js';
import { summarizeStations } from './air-data.js';

export const DEFAULT_TTL_MS = 10 * 60 * 1000;

function toFogData(snapshot, mode) {
  const summary = summarizeStations(snapshot.stations);
  return {
    mode,
    source: snapshot.source || 'CNEMC',
    observedAt: snapshot.observedAt || snapshot.fetchedAt,
    fetchedAt: snapshot.fetchedAt || new Date().toISOString(),
    meanPm25: summary.meanPm25,
    meanAqi: Number.isFinite(snapshot.meanAqi) ? snapshot.meanAqi : 0,
    trend: summary.trend,
    spread: summary.spread,
    cityCoverage: snapshot.cityCoverage || 0,
    stationCount: summary.stationCount,
    stations: summary.stations,
    ...(mode === 'stale'
      ? { warning: '实时数据刷新失败，当前展示最后一次成功数据。' }
      : {})
  };
}

export function createAirService({
  source,
  ttlMs = DEFAULT_TTL_MS,
  now = Date.now,
  log = () => {}
} = {}) {
  if (!source || typeof source.fetchSnapshot !== 'function') {
    throw new TypeError('A data source with fetchSnapshot() is required');
  }

  let cache = null;
  let lastSnapshot = null;
  let pending = null;

  async function refresh() {
    try {
      const snapshot = await source.fetchSnapshot();
      lastSnapshot = snapshot;
      const data = toFogData(snapshot, 'live');
      cache = { cachedAt: now(), data };
      return data;
    } catch (error) {
      log(`Air data refresh failed: ${error?.message || error}`);
      if (lastSnapshot) {
        return toFogData(lastSnapshot, 'stale');
      }
      return createDemoData(new Date(now()));
    }
  }

  async function getFogData() {
    if (cache && now() - cache.cachedAt < ttlMs) {
      return cache.data;
    }

    if (!pending) {
      pending = refresh().finally(() => {
        pending = null;
      });
    }

    return pending;
  }

  return { getFogData };
}
