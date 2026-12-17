import { hashString } from '../../../shared/deterministic.js';
import { CN_RU_PROFILE, RU_CN_PROFILE } from './profiles.js';
import { chinaRelevanceRu, russiaRelevance } from './relevance.js';

const CN_RU_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['俄罗斯政府', '克里姆林宫', '普京', '外交部', '会谈', '中俄'], palette: ['#9f251d', '#c63a24', '#e0a24a', '#f3dfbd', '#512621'], motif: 'twin-bird-window' },
  { id: 'energy', label: 'Energy & Resources', keywords: ['能源', '天然气', '石油', '管道', '电力', '核能'], palette: ['#8f1f1c', '#bd3423', '#df9b3c', '#f1dab2', '#46221f'], motif: 'derrick-paper-cut' },
  { id: 'trade', label: 'Trade & Transport', keywords: ['贸易', '投资', '出口', '进口', '班列', '铁路', '物流'], palette: ['#a42620', '#d44a2d', '#e7a543', '#f2dcb7', '#263f5f'], motif: 'caravan-lattice' },
  { id: 'security', label: 'Security & Regions', keywords: ['安全', '军事', '边境', '乌克兰', '远东', '演习'], palette: ['#7e1d1b', '#b22e23', '#ce7f32', '#ecd5ab', '#33221f'], motif: 'fortress-window' },
  { id: 'science', label: 'Science & Space', keywords: ['航天', '太空', '科技', '卫星', '科研', '创新'], palette: ['#a02520', '#ca452a', '#dda043', '#f0dcb7', '#1d5a61'], motif: 'orbit-flower' },
  { id: 'culture', label: 'Culture & Society', keywords: ['文化', '教育', '艺术', '音乐', '城市', '民众'], palette: ['#a22822', '#cf4a2d', '#e2a442', '#f5dfb9', '#6f2e25'], motif: 'festival-medallion' }
];

const RU_CN_THEMES = [
  { id: 'politics', label: 'Politics & Security', keywords: ['Китай', 'Пекин', 'Тайван', 'Гонконг', 'Си Цзиньпин', 'безопасность'], palette: ['#171b27', '#d6322f', '#f2c84b', '#2f61a7', '#f4ead4', '#e26a2c'], geometryKey: 'orbital-collision' },
  { id: 'economy', label: 'Economy & Trade', keywords: ['экономика', 'торговля', 'экспорт', 'импорт', 'пошлина', 'Китай'], palette: ['#1b2740', '#2d6ea3', '#e39a38', '#cb3c33', '#f1d9a8', '#262626'], geometryKey: 'diagonal-exchange' },
  { id: 'technology', label: 'Technology & Industry', keywords: ['технологии', 'чип', 'искусственный интеллект', 'промышленность', 'электромобиль'], palette: ['#173b8f', '#6e3f9a', '#f2c84b', '#e24a35', '#f4ead4', '#171b27'], geometryKey: 'orbital-collision' },
  { id: 'society', label: 'Society & Daily Life', keywords: ['общество', 'население', 'образование', 'работа', 'жизнь'], palette: ['#0f6b68', '#e27052', '#f0c96a', '#22334f', '#f4ead4', '#1b1b1b'], geometryKey: 'floating-crowd' },
  { id: 'climate', label: 'Climate & Environment', keywords: ['климат', 'экология', 'энергия', 'вода', 'выбросы'], palette: ['#1d6b52', '#2b7e91', '#d89c3c', '#e8dcc0', '#263333', '#d04a3a'], geometryKey: 'wave-grid' },
  { id: 'culture', label: 'Culture & Media', keywords: ['культура', 'музыка', 'медиа', 'кино', 'спорт'], palette: ['#6c2c7d', '#dc3f5a', '#f2c64d', '#2e55a0', '#f4e9d3', '#171717'], geometryKey: 'stage-counterpoint' }
];

function chooseTheme(article, themes, seed) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((word) => text.includes(word.toLowerCase()));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

export function buildCnRuSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => russiaRelevance(article) > 0);
  if (!lead) throw new Error('NO_RUSSIA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = chooseTheme(lead, CN_RU_THEMES, seed);
  return {
    version: 1, ...CN_RU_PROFILE, status, day, generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: { ...theme.theme, symmetry: seed % 2 ? 'radial' : 'vertical', pieceCount: 28 + (seed % 25), cutDensity: 0.58 + ((seed >>> 4) % 38) / 100, dominantScale: 0.78 + ((seed >>> 9) % 32) / 100 },
    reasoning: { matchedTerms: theme.matches, score: theme.score }, seed, sourceErrors: errors
  };
}

export function buildRuCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceRu(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = chooseTheme(lead, RU_CN_THEMES, seed);
  return {
    version: 1, ...RU_CN_PROFILE, status, day, generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'Для этого материала аннотация не указана.', url: lead.url },
    theme: { ...theme.theme, diagonal: seed % 2 ? 'rising' : 'falling', density: 0.48 + ((seed >>> 5) % 42) / 100, tension: 0.42 + ((seed >>> 11) % 48) / 100, pointCount: 16 + (seed % 18), lineCount: 8 + ((seed >>> 4) % 10), planeCount: 5 + ((seed >>> 8) % 7) },
    reasoning: { matchedTerms: theme.matches, score: theme.score }, seed, sourceErrors: errors
  };
}
