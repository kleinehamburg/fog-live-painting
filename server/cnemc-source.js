import {
  median,
  parseNumber,
  selectRepresentativeStations
} from './air-data.js';

export const CNEMC_CITY_URL =
  'https://air.cnemc.cn:18007/CityData/GetAllCityRealTimeAQIModels';
export const CNEMC_STATION_URL =
  'https://air.cnemc.cn:18007/CityData/GetAQIDataPublishLive';

export const REPRESENTATIVE_CITIES = [
  '北京市', '天津市', '石家庄市', '唐山市', '太原市', '呼和浩特市',
  '沈阳市', '大连市', '长春市', '哈尔滨市', '上海市', '南京市',
  '苏州市', '徐州市', '杭州市', '宁波市', '温州市', '合肥市',
  '福州市', '厦门市', '南昌市', '济南市', '青岛市', '郑州市',
  '洛阳市', '武汉市', '宜昌市', '长沙市', '广州市', '深圳市',
  '珠海市', '佛山市', '东莞市', '中山市', '南宁市', '海口市',
  '三亚市', '重庆市', '成都市', '绵阳市', '贵阳市', '昆明市',
  '拉萨市', '西安市', '兰州市', '西宁市', '银川市', '乌鲁木齐市'
];

export async function fetchJson(url, { timeoutMs = 8000 } = {}) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json, text/plain, */*',
      referer: 'https://air.cnemc.cn:18007/',
      'user-agent': 'FogLivePainting/1.0 (+local art project)'
    },
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (!response.ok) {
    throw new Error(`Public air API returned ${response.status}`);
  }

  return response.json();
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => run())
  );
  return results;
}

export function createCnemcSource({
  fetchJson: requestJson = fetchJson,
  cities = REPRESENTATIVE_CITIES,
  cityUrl = CNEMC_CITY_URL,
  stationUrl = CNEMC_STATION_URL,
  now = () => new Date()
} = {}) {
  async function fetchSnapshot() {
    const cityRows = await requestJson(cityUrl);
    if (!Array.isArray(cityRows)) {
      throw new Error('CNEMC city response is not an array');
    }

    const batches = await mapWithConcurrency(cities, 8, async (cityName) => {
      const endpoint = `${stationUrl}?cityName=${encodeURIComponent(cityName)}`;
      try {
        const rows = await requestJson(endpoint);
        return Array.isArray(rows) ? rows : [];
      } catch {
        return [];
      }
    });

    const stations = selectRepresentativeStations(batches.flat(), cityRows);
    if (stations.length < 12) {
      throw new Error(`Only ${stations.length} usable CNEMC stations`);
    }

    const observedAt = stations
      .map((station) => station.observedAt)
      .filter(Boolean)
      .sort()
      .at(-1) || now().toISOString();

    return {
      source: 'CNEMC',
      observedAt,
      fetchedAt: now().toISOString(),
      cityCoverage: cityRows.length,
      meanAqi: Number(median(
        cityRows
          .map((city) => parseNumber(city.AQI))
          .filter(Number.isFinite)
      ).toFixed(0)),
      stations
    };
  }

  return { fetchSnapshot };
}
