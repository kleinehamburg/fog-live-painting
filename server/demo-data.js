import { median, parseNumber, summarizeStations } from './air-data.js';

const DEMO_CITIES = [
  ['北京市', 39.9042, 116.4074], ['哈尔滨市', 45.8038, 126.5349],
  ['上海市', 31.2304, 121.4737], ['南京市', 32.0603, 118.7969],
  ['杭州市', 30.2741, 120.1551], ['合肥市', 31.8206, 117.2272],
  ['福州市', 26.0745, 119.2965], ['南昌市', 28.6829, 115.8579],
  ['济南市', 36.6512, 117.1201], ['郑州市', 34.7466, 113.6254],
  ['武汉市', 30.5928, 114.3055], ['长沙市', 28.2282, 112.9388],
  ['广州市', 23.1291, 113.2644], ['深圳市', 22.5431, 114.0579],
  ['南宁市', 22.8170, 108.3665], ['海口市', 20.0440, 110.1999],
  ['重庆市', 29.5630, 106.5516], ['成都市', 30.5728, 104.0668],
  ['贵阳市', 26.6470, 106.6302], ['昆明市', 25.0389, 102.7183],
  ['拉萨市', 29.6520, 91.1721], ['西安市', 34.3416, 108.9398],
  ['兰州市', 36.0611, 103.8343], ['西宁市', 36.6171, 101.7782],
  ['银川市', 38.4872, 106.2309], ['乌鲁木齐市', 43.8256, 87.6168],
  ['沈阳市', 41.8057, 123.4315], ['天津市', 39.0842, 117.2009],
  ['石家庄市', 38.0428, 114.5149], ['太原市', 37.8706, 112.5489],
  ['青岛市', 36.0671, 120.3826], ['厦门市', 24.4798, 118.0894]
];

function seededWave(index, time) {
  const phase = index * 1.618 + time / 3600000;
  return 0.5 + 0.5 * Math.sin(phase) * Math.cos(phase * 0.37);
}

export function createDemoData(date = new Date()) {
  const time = date.getTime();
  const stations = DEMO_CITIES.map(([city, lat, lon], index) => {
    const regional = seededWave(index, time);
    const hotspot = index % 7 === 0 ? 38 * seededWave(index + 3, time) : 0;
    const pm25 = Number((16 + regional * 56 + hotspot).toFixed(1));
    const pm25_24h = Number((pm25 - 12 + seededWave(index + 11, time) * 22).toFixed(1));
    return {
      id: `demo-${city}`,
      city,
      name: '演示站',
      lat,
      lon,
      pm25,
      pm25_24h,
      aqi: Math.round(pm25 * 1.55),
      observedAt: date.toISOString()
    };
  });

  const summary = summarizeStations(stations);
  return {
    mode: 'demo',
    source: 'SYNTHETIC DEMO',
    observedAt: date.toISOString(),
    fetchedAt: date.toISOString(),
    meanPm25: summary.meanPm25,
    meanAqi: Math.round(median(stations.map((station) => station.aqi).map(parseNumber))),
    trend: summary.trend,
    spread: summary.spread,
    cityCoverage: 0,
    stationCount: summary.stationCount,
    stations: summary.stations,
    warning: '实时数据不可用，当前为艺术演示数据。'
  };
}
