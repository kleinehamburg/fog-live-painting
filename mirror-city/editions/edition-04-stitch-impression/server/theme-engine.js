import { hashString } from '../../../shared/deterministic.js';
import { CN_FR_PROFILE, FR_CN_PROFILE } from './profiles.js';
import { chinaRelevanceFr, franceRelevance } from './relevance.js';

const CN_FR_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['法国政府', '马克龙', '议会', '法案', '外交', '巴黎'], palette: ['#f4ead8', '#7ca9a0', '#294d76', '#c8a364', '#b94c4a', '#d6b8aa'], motif: 'republic-palace-medallion' },
  { id: 'economy', label: 'Economy & Trade', keywords: ['法国经济', '贸易', '投资', '空客', '葡萄酒', '出口'], palette: ['#f3eadb', '#6f9aa1', '#24486f', '#d29b54', '#bb6872', '#d7c7ad'], motif: 'river-trade-bridge' },
  { id: 'technology', label: 'Technology & Science', keywords: ['科技', '网络', '数字', '人工智能', '航天', '研究'], palette: ['#f2ece1', '#809ba5', '#3f5d86', '#aeb8ba', '#6d9b8d', '#c8a96b'], motif: 'signal-vine' },
  { id: 'culture', label: 'Culture & Society', keywords: ['文化', '艺术', '电影', '教育', '时尚', '生活'], palette: ['#f7ecdf', '#7da9a3', '#395581', '#cf8090', '#b94c4a', '#d3b16f'], motif: 'garden-bird-silk' },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '能源', '环保', '核能', '农业', '海洋'], palette: ['#f1ede0', '#76a39a', '#3e7183', '#b0ba8c', '#c99954', '#d7c5aa'], motif: 'river-reeds' },
  { id: 'society', label: 'Cities & Daily Life', keywords: ['城市', '社会', '民众', '交通', '住房', '旅游'], palette: ['#f5eadb', '#85a8a1', '#334f79', '#cc7f92', '#b64f4c', '#caaa6c'], motif: 'boulevard-figures' }
];
const FR_CN_THEMES = [
  { id: 'politics', label: 'Politics & Security', keywords: ['Chine', 'Pékin', 'Taiwan', 'Hong Kong', 'Xi Jinping', 'sécurité'], palette: ['#ecd9bd', '#d98f6a', '#6f91a5', '#456a74', '#b35e6e', '#f2ead8', '#2c4150'], sceneKey: 'boulevard-rain' },
  { id: 'economy', label: 'Economy & Trade', keywords: ['économie', 'commerce', 'export', 'import', 'industrial', 'Chine'], palette: ['#f0d7ad', '#d99558', '#7697a3', '#54755d', '#b86b72', '#f4ead8', '#324c5c'], sceneKey: 'harbour-morning' },
  { id: 'technology', label: 'Technology & Industry', keywords: ['technologie', 'puce', 'intelligence artificielle', 'industrie', 'voiture électrique'], palette: ['#eadcc4', '#e29758', '#608aa4', '#355e6c', '#c06a6d', '#f5ecd9', '#263d4d'], sceneKey: 'railway-light' },
  { id: 'society', label: 'Society & Daily Life', keywords: ['société', 'population', 'éducation', 'travail', 'vie'], palette: ['#f2dfbd', '#e5a36e', '#759ba1', '#658265', '#c47b86', '#f7eedc', '#334b55'], sceneKey: 'garden-dusk' },
  { id: 'climate', label: 'Climate & Environment', keywords: ['climat', 'environnement', 'énergie', 'eau', 'émissions'], palette: ['#e8e3cf', '#d6b06e', '#628e8e', '#3d6d66', '#b7786c', '#f3ecdd', '#29464c'], sceneKey: 'river-noon' },
  { id: 'culture', label: 'Culture & Media', keywords: ['culture', 'musique', 'média', 'film', 'sport'], palette: ['#f1dcb9', '#dc9166', '#6f8fa5', '#5d7e65', '#b96079', '#f6efde', '#304655'], sceneKey: 'garden-dusk' }
];

function choose(article, themes, seed) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) { const matches = theme.keywords.filter((word) => text.includes(word.toLowerCase())); if (matches.length > best.score) best = { theme, matches, score: matches.length }; }
  return best;
}

export function buildCnFrSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => franceRelevance(article) > 0); if (!lead) throw new Error('NO_FRANCE_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`), picked = choose(lead, CN_FR_THEMES, seed);
  return { version: 1, ...CN_FR_PROFILE, status, day, generatedAt: now.toISOString(), source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt }, article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url }, theme: { ...picked.theme, stitchStyle: seed % 2 ? 'satin-and-seed' : 'long-and-short', stitchDensity: 0.56 + ((seed >>> 4) % 40) / 100, threadCount: 24 + (seed % 20), sheen: 0.42 + ((seed >>> 9) % 32) / 100 }, reasoning: { matchedTerms: picked.matches, score: picked.score }, seed, sourceErrors: errors };
}

export function buildFrCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceFr(article) > 0); if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`), picked = choose(lead, FR_CN_THEMES, seed);
  return { version: 1, ...FR_CN_PROFILE, status, day, generatedAt: now.toISOString(), source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt }, article: { title: lead.title, summary: lead.summary || 'Aucun résumé n’est fourni pour cet article.', url: lead.url }, theme: { ...picked.theme, light: seed % 2 ? 'morning' : 'dusk', strokeCount: 380 + (seed % 220), strokeLength: 18 + ((seed >>> 4) % 28), blurSoftness: 0.38 + ((seed >>> 8) % 44) / 100, reflection: 0.35 + ((seed >>> 12) % 55) / 100 }, reasoning: { matchedTerms: picked.matches, score: picked.score }, seed, sourceErrors: errors };
}
