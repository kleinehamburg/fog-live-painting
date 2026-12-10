const PM25_CEILING = 1000;

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function parsePm25(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? clamp(value, 0, PM25_CEILING) : null;
  }

  if (typeof value !== 'string') return null;

  const text = value.trim();
  if (!text || text === '/' || /^na$/i.test(text)) return null;

  const lessThan = text.match(/^[<≤]\s*([\d.]+)$/);
  if (lessThan) {
    const upperBound = Number(lessThan[1]);
    return Number.isFinite(upperBound) ? Math.min(2, upperBound) : null;
  }

  const numeric = Number(text.replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(numeric) ? clamp(numeric, 0, PM25_CEILING) : null;
}

export function parseNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string') return null;
  const numeric = Number(value.trim().replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(numeric) ? numeric : null;
}

export function median(values) {
  const valid = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const middle = Math.floor(valid.length / 2);
  return valid.length % 2 === 0
    ? (valid[middle - 1] + valid[middle]) / 2
    : valid[middle];
}

export function quantile(values, q) {
  const valid = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  if (valid.length === 1) return valid[0];

  const position = clamp(q, 0, 1) * (valid.length - 1);
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  const fraction = position - lower;
  return valid[lower] + (valid[upper] - valid[lower]) * fraction;
}

export function summarizeStations(stations) {
  const validStations = Array.isArray(stations)
    ? stations.filter((station) => Number.isFinite(station?.pm25))
    : [];
  const values = validStations.map((station) => station.pm25);
  const trends = validStations
    .filter((station) => Number.isFinite(station.pm25_24h))
    .map((station) => station.pm25 - station.pm25_24h);

  const meanPm25 = median(values);
  const trend = median(trends);
  const low = quantile(values, 0.1);
  const high = quantile(values, 0.9);
  const spread = clamp(
    (high - low) / Math.max(28, meanPm25 * 2.2),
    0,
    1
  );

  return {
    meanPm25: Number(meanPm25.toFixed(1)),
    trend: Number(trend.toFixed(1)),
    spread: Number(spread.toFixed(2)),
    stationCount: validStations.length,
    stations: validStations
  };
}

export function normalizeCnemcStations(stationRows, cityRows = []) {
  if (!Array.isArray(stationRows)) return [];

  const cityCoordinates = new Map(
    (Array.isArray(cityRows) ? cityRows : []).map((city) => [
      city.Area,
      {
        lat: parseNumber(city.Latitude),
        lon: parseNumber(city.Longitude)
      }
    ])
  );

  return stationRows.flatMap((row) => {
    const pm25 = parsePm25(row?.PM2_5);
    if (pm25 === null) return [];

    const city = String(row?.Area || '全国').trim();
    const name = String(row?.PositionName || row?.StationCode || '监测点').trim();
    const cityPoint = cityCoordinates.get(city);
    const lat = parseNumber(row?.Latitude) ?? cityPoint?.lat;
    const lon = parseNumber(row?.Longitude) ?? cityPoint?.lon;

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [];

    return [{
      id: `${city}-${name}`,
      city,
      name,
      lat,
      lon,
      pm25,
      pm25_24h: parsePm25(row?.PM2_5_24h),
      aqi: parseNumber(row?.AQI),
      observedAt: row?.TimePoint || null
    }];
  });
}

export function selectRepresentativeStations(stationRows, cityRows = []) {
  const stations = normalizeCnemcStations(stationRows, cityRows);
  const groups = new Map();

  for (const station of stations) {
    if (!groups.has(station.city)) groups.set(station.city, []);
    groups.get(station.city).push(station);
  }

  return [...groups.values()].map((group) => {
    const cityMedian = median(group.map((station) => station.pm25));
    return group
      .slice()
      .sort((a, b) => Math.abs(a.pm25 - cityMedian) - Math.abs(b.pm25 - cityMedian))[0];
  });
}
