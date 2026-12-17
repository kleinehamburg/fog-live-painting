import { hashString } from '../../../shared/deterministic.js';
import { CN_ES_PROFILE, ES_CN_PROFILE } from './profiles.js';
import { chinaRelevanceSpain, spainRelevanceChina } from './relevance.js';

const CN_ES_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['西班牙政府', '西班牙首相', '桑切斯', '外交', '中西', '议会', '马德里', '加泰罗尼亚', '欧盟', '北约'], palette: ['#a62c26', '#1b343b', '#d7a43a', '#f3e5c8', '#3f7268', '#a85b32'], scenes: ['alhambra-dougong', 'windmill-dougong', 'bull-dougong'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['贸易', '投资', '出口', '进口', '企业', '市场', '汽车', '旅游', '橄榄油', '葡萄酒', '可再生能源'], palette: ['#ad3027', '#20383b', '#d7a13c', '#f4e7cc', '#44766a', '#b46435'], scenes: ['windmill-dougong', 'olive-dougong', 'guitar-dougong'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['科技', '人工智能', '机器人', '能源', '可再生能源', '航天', '制造', '高铁', '汽车'], palette: ['#a62d28', '#1c3842', '#d3a03d', '#f2e5cb', '#3e736f', '#a95738'], scenes: ['windmill-dougong', 'olive-dougong', 'alhambra-dougong'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['社会', '民众', '教育', '人口', '城市', '生活', '旅游', '文化', '足球', '西甲', '皇马', '巴萨'], palette: ['#ab2c26', '#1d3537', '#d8a53e', '#f5e8ce', '#40736a', '#b15d32'], scenes: ['bull-dougong', 'fan-dougong', 'guitar-dougong'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['文化', '艺术', '电影', '音乐', '时尚', '美食', '旅游', '传统', '弗拉门戈', '高迪'], palette: ['#ae2a25', '#1b343b', '#dbaa43', '#f6e9cf', '#3e7368', '#b35a35'], scenes: ['fan-dougong', 'guitar-dougong', 'alhambra-dougong'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '环境', '能源', '农业', '海洋', '灾害', '干旱', '山火', '绿色'], palette: ['#a52e27', '#20383a', '#d6a23b', '#f3e7cd', '#47786b', '#ab6035'], scenes: ['windmill-dougong', 'olive-dougong', 'alhambra-dougong'] }
];

const ES_CN_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['china', 'chino', 'pekin', 'xi jinping', 'taiwan', 'hong kong', 'gobierno chino', 'diplomacia', 'otan', 'relaciones'], palette: ['#176b87', '#e2a437', '#c9572d', '#f3e6c9', '#3f8b72', '#7c4b9a'], scenes: ['dragon-mosaic', 'great-wall-gaudi', 'pagoda-spires'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['economia', 'comercio', 'exportaciones', 'importaciones', 'inversiones', 'empresas', 'mercado', 'automoviles', 'tecnologia', 'moda'], palette: ['#1b6d88', '#dfa23d', '#c55b31', '#f4e7cd', '#438a73', '#76509a'], scenes: ['pagoda-spires', 'skyline-gaudi', 'train-mosaic'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['tecnologia', 'inteligencia artificial', 'semiconductores', 'vehiculos electricos', 'robotica', 'industria', 'energia'], palette: ['#1a6988', '#e4a43a', '#c95930', '#f2e6ce', '#3d8a7b', '#7350a0'], scenes: ['train-mosaic', 'skyline-gaudi', 'pagoda-spires'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['sociedad', 'poblacion', 'educacion', 'ciudad', 'vida', 'turismo', 'cultura', 'deporte'], palette: ['#1b6d89', '#e1a23b', '#c7562c', '#f4e6c8', '#418a70', '#7a4e98'], scenes: ['panda-park', 'lantern-arcade', 'great-wall-gaudi'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['cultura', 'cine', 'musica', 'arte', 'tradicion', 'cocina', 'te', 'dragon'], palette: ['#196b89', '#e4a53a', '#cb572d', '#f5e8cf', '#3f8d75', '#7c4a9d'], scenes: ['dragon-mosaic', 'lantern-arcade', 'panda-park'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['clima', 'medio ambiente', 'energia', 'naturaleza', 'agua', 'agricultura', 'verde'], palette: ['#1d6f89', '#dfa33b', '#c45d33', '#f3e7cf', '#448d75', '#78509b'], scenes: ['great-wall-gaudi', 'panda-park', 'pagoda-spires'] }
];

const normalize = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function choose(article, themes, seed) {
  const text = normalize(`${article.title} ${article.summary}`);
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((keyword) => text.includes(normalize(keyword)));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

export function buildCnEsSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => spainRelevanceChina(article) > 0);
  if (!lead) throw new Error('NO_SPAIN_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, CN_ES_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...CN_ES_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      bracketCount: 5 + (seed % 4),
      ornamentCount: 16 + (seed % 13),
      span: Math.round((0.58 + ((seed >>> 3) % 28) / 100) * 100) / 100,
      tierCount: 3 + (seed % 2),
      ribbonCount: 3 + (seed % 3)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}

export function buildEsCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceSpain(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, ES_CN_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...ES_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'No hay resumen disponible para esta noticia.', url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      towerCount: 3 + (seed % 4),
      mosaicDensity: Math.round((0.56 + ((seed >>> 4) % 3) / 10) * 100) / 100,
      archCount: 4 + (seed % 4),
      shardCount: 18 + (seed % 16)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}
