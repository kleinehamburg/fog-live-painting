import { hashString } from '../../../shared/deterministic.js';
import { CN_IT_PROFILE, IT_CN_PROFILE } from './profiles.js';
import { chinaRelevanceItaly, italyRelevanceChina } from './relevance.js';

const CN_IT_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['意大利政府', '意大利总理', '梅洛尼', '外交', '欧盟', '北约', '中意', '议会', '罗马'], palette: ['#b51f2b', '#171214', '#e0a83a', '#f4ead5', '#1d6a6e', '#2a4e9b'], motifs: ['colosseum-mask', 'opera-mask'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['贸易', '投资', '出口', '进口', '企业', '市场', '时尚', '设计', '汽车', '法拉利', '菲亚特', '普拉达', '古驰'], palette: ['#b4212c', '#191315', '#dca23c', '#f4ead5', '#1d6668', '#264e9c'], motifs: ['auto-mask', 'colosseum-mask'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['科技', '人工智能', '机器人', '汽车', '能源', '航天', '产业', '制造', '设计'], palette: ['#ad202b', '#161416', '#d9a33c', '#f3e9d4', '#1f6c72', '#214a9a'], motifs: ['auto-mask', 'pisa-mask'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['社会', '民众', '教育', '人口', '城市', '生活', '旅游', '文化', '足球', '意甲'], palette: ['#b4232e', '#181315', '#e2aa40', '#f5ebd6', '#1e6b66', '#2b519d'], motifs: ['venice-mask', 'pisa-mask'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['文化', '艺术', '电影', '音乐', '时尚', '歌剧', '美食', '旅游', '传统'], palette: ['#b51c2d', '#171214', '#e4ad42', '#f6ecd8', '#1c6b6d', '#2f529e'], motifs: ['opera-mask', 'venice-mask'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '环境', '能源', '农业', '海洋', '灾害', '绿色', '火山'], palette: ['#ac232d', '#171416', '#d89f3d', '#f3e9d5', '#206e70', '#28509a'], motifs: ['pisa-mask', 'venice-mask'] }
];

const IT_CN_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['Cina', 'cinese', 'Pechino', 'Xi Jinping', 'Taiwan', 'Hong Kong', 'governo', 'diplomazia', 'UE', 'NATO'], palette: ['#64111b', '#981f2d', '#d9a84a', '#f5e8ce', '#1a2c45', '#3b6b5d'], scenes: ['great-wall-aria', 'lantern-skyline'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['Cina', 'economia', 'commercio', 'export', 'import', 'investimenti', 'aziende', 'mercato', 'auto', 'moda'], palette: ['#68121c', '#9c202e', '#ddaa4b', '#f5e7cc', '#1c2e48', '#3c6a5b'], scenes: ['train-crescendo', 'lantern-skyline'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['Cina', 'tecnologia', 'intelligenza artificiale', 'semiconduttori', 'EV', 'robot', 'industria', 'energia'], palette: ['#63131c', '#96212e', '#d6a54a', '#f4e8d0', '#192d49', '#3d6a64'], scenes: ['train-crescendo', 'panda-duet'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['Cina', 'società', 'popolazione', 'educazione', 'città', 'vita', 'turismo', 'cultura'], palette: ['#69131d', '#9d2230', '#dfa94d', '#f6ead2', '#1c2c43', '#3a6b5e'], scenes: ['panda-duet', 'great-wall-aria'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['Cina', 'cultura', 'cinema', 'musica', 'arte', 'tradizione', 'cucina', 'tè'], palette: ['#6b101c', '#a02031', '#e3ac4e', '#f7ebd4', '#1d2b48', '#42695f'], scenes: ['dragon-finale', 'lantern-skyline'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['Cina', 'clima', 'ambiente', 'energia', 'natura', 'acqua', 'agricoltura', 'green'], palette: ['#62131b', '#94232d', '#d7a64a', '#f4e8cf', '#1a2e42', '#3e6c5e'], scenes: ['great-wall-aria', 'panda-duet'] }
];

function choose(article, themes, seed) {
  const text = `${article.title} ${article.summary}`.toLowerCase();
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

export function buildCnItSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => italyRelevanceChina(article) > 0);
  if (!lead) throw new Error('NO_ITALY_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, CN_IT_THEMES, seed);
  const { motifs, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...CN_IT_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...baseTheme,
      motif: motifs[seed % motifs.length],
      maskCount: 5 + (seed % 4),
      ornamentCount: 18 + (seed % 12),
      flameIntensity: 0.55 + ((seed >>> 4) % 40) / 100,
      ribbonCount: 3 + (seed % 4)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}

export function buildItCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceItaly(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, IT_CN_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...IT_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'Nessun riassunto disponibile per questo articolo.', url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      ariaSeed: seed % 900000,
      tempo: 82 + (seed % 26),
      staveCount: 2 + (seed % 2),
      petalCount: 10 + (seed % 8)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}
