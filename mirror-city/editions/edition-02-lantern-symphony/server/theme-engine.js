import { hashString } from '../../../shared/deterministic.js';
import { CN_DE_PROFILE, DE_CN_PROFILE } from './profiles.js';
import { chinaRelevanceDe, germanyRelevance } from './relevance.js';

const CN_DE_THEMES = [
  { id: 'politics', label: 'Federal Politics', keywords: ['德国政府', '联邦议院', '总理', '选举', '政党', '柏林'], palette: ['#9f2f24', '#d79a34', '#176a5b', '#203f58', '#f1d9a5'], motif: 'civic-fish' },
  { id: 'industry', label: 'Industry & Trade', keywords: ['德国工业', '大众', '宝马', '西门子', '贸易', '关税', '汽车'], palette: ['#b53a27', '#d28a2f', '#2c6d61', '#163e5b', '#f2d08d'], motif: 'procession-fish' },
  { id: 'society', label: 'Society & Cities', keywords: ['住房', '教育', '移民', '就业', '社会', '城市'], palette: ['#a52d34', '#c47c32', '#39756b', '#3d506b', '#f3dfb8'], motif: 'market-fish' },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '能源', '环保', '洪水', '可再生'], palette: ['#25685f', '#6d8d5a', '#cf7e2d', '#b23d2d', '#eadcb9'], motif: 'river-fish' },
  { id: 'culture', label: 'Culture & Education', keywords: ['文化', '音乐', '大学', '教育', '博物馆'], palette: ['#a32b3b', '#dd9b31', '#286e67', '#344d72', '#f0d8ad'], motif: 'festival-fish' }
];

const DE_CN_THEMES = [
  { id: 'politics', label: 'Politics & Security', keywords: ['Peking', 'China', 'Taiwan', 'Hongkong', 'Xi Jinping', 'Sicherheit'], key: 'D', mode: 'minor', tempo: 72, instrumentFocus: ['strings', 'brass'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['Handel', 'Wirtschaft', 'Export', 'Zoll', 'Technologie', 'China'], key: 'G', mode: 'major', tempo: 96, instrumentFocus: ['strings', 'woodwinds'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['Technologie', 'Chip', 'KI', 'Industrie', 'Elektroauto'], key: 'A', mode: 'dorian', tempo: 108, instrumentFocus: ['woodwinds', 'brass', 'percussion'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['Bevölkerung', 'Gesellschaft', 'Bildung', 'Arbeit', 'China'], key: 'F', mode: 'major', tempo: 84, instrumentFocus: ['strings', 'woodwinds'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['Klima', 'Umwelt', 'Energie', 'Wasser', 'Emission'], key: 'E', mode: 'minor', tempo: 66, instrumentFocus: ['strings', 'percussion'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['Kultur', 'Musik', 'Medien', 'Film', 'Sport'], key: 'C', mode: 'major', tempo: 88, instrumentFocus: ['woodwinds', 'strings'] }
];

function pickTheme(article, themes, seed) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

export function buildCnDeSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => germanyRelevance(article) > 0);
  if (!lead) throw new Error('NO_GERMANY_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = pickTheme(lead, CN_DE_THEMES, seed);
  return {
    version: 1,
    ...CN_DE_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...theme.theme,
      fishCount: 5 + (seed % 5),
      processionDirection: seed % 2 ? 'upstream' : 'downstream',
      lanternScale: 0.72 + ((seed >>> 4) % 36) / 100
    },
    reasoning: { matchedTerms: theme.matches, score: theme.score },
    seed,
    sourceErrors: errors
  };
}

export function buildDeCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceDe(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const theme = pickTheme(lead, DE_CN_THEMES, seed);
  return {
    version: 1,
    ...DE_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'Für diesen Beitrag wurde keine Zusammenfassung bereitgestellt.', url: lead.url },
    theme: {
      ...theme.theme,
      meter: seed % 3 === 0 ? '3/4' : '4/4',
      counterpoint: 2 + ((seed >>> 3) % 3),
      dynamic: 0.45 + ((seed >>> 7) % 45) / 100,
      scoreSeed: seed
    },
    reasoning: { matchedTerms: theme.matches, score: theme.score },
    seed,
    sourceErrors: errors
  };
}
