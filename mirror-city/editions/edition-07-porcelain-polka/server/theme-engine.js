import { hashString } from '../../../shared/deterministic.js';
import { CN_JP_PROFILE, JP_CN_PROFILE } from './profiles.js';
import { chinaRelevanceJapan, japanRelevanceChina } from './relevance.js';

const CN_JP_THEMES = [
  { id: 'politics', label: 'Politics & Security', keywords: ['日本政府', '日本首相', '安保', '自卫队', '外交', '中日', '国会', '防卫', '安保三文件'], palette: ['#12366e', '#275ca2', '#78a4d2', '#d5e4f0', '#f7faf5'], motifs: ['fuji-waves', 'torii-lake'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['贸易', '投资', '出口', '进口', '日元', '日本经济', '日本央行', '企业', '市场', '丰田', '索尼', '半导体'], palette: ['#14386f', '#2b5fa3', '#77a3d1', '#d6e5f1', '#f8fbf7'], motifs: ['shinkansen-city', 'lantern-market'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['科技', '半导体', '人工智能', '汽车', '机器人', '电池', '产业', '制造', '新材料'], palette: ['#113262', '#24579a', '#6f9dcc', '#d0e0ed', '#f6faf7'], motifs: ['shinkansen-city', 'fuji-waves'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['社会', '民众', '教育', '人口', '城市', '生活', '旅游', '文化', '少子化'], palette: ['#173a70', '#2a5f9f', '#7ba4cf', '#d7e5f0', '#f8fbf7'], motifs: ['tea-garden', 'lantern-market'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['文化', '电影', '动漫', '音乐', '樱花', '茶道', '艺术', '旅游', '传统'], palette: ['#15376d', '#2d60a4', '#7aa5d2', '#d7e5f1', '#f8fbf7'], motifs: ['crane-blossom', 'tea-garden'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '环境', '能源', '地震', '海啸', '核', '海洋', '灾害', '绿色'], palette: ['#163b72', '#2c62a6', '#78a3d0', '#d3e3ef', '#f7faf6'], motifs: ['fuji-waves', 'tea-garden'] }
];

const JP_CN_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['中国', 'china', '外交', '首脳', '会談', '台湾', '香港', '安保', '防衛', '南シナ海', '習近平'], palette: ['#f4cf2f', '#e7352e', '#1f57aa', '#141414', '#fff7e6', '#ef99b7'], scenes: ['dotted-dragon', 'dotted-great-wall'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['中国', 'china', '経済', '貿易', '投資', '輸出', '輸入', '企業', '市場', '半導体', 'EV'], palette: ['#f5d33b', '#e6332f', '#275caf', '#161616', '#fff8e8', '#44b79c'], scenes: ['dotted-skyline', 'dotted-train'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['中国', 'china', 'AI', '半導体', 'EV', 'ロボット', '技術', '電池', '通信', '宇宙'], palette: ['#f3d538', '#e53c35', '#1c5db8', '#101010', '#fff8e8', '#f18faf'], scenes: ['dotted-train', 'dotted-skyline'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['中国', 'china', '社会', '教育', '人口', '生活', '都市', '観光', '文化', '若者'], palette: ['#f6d43a', '#e7332f', '#2259ad', '#121212', '#fff7e8', '#40b7a3'], scenes: ['dotted-panda', 'dotted-river'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['中国', 'china', '文化', '映画', 'アニメ', '音楽', '芸術', '料理', '茶', '伝統'], palette: ['#f5d13a', '#e33a51', '#2d5fb5', '#111111', '#fff7e8', '#f48fb2'], scenes: ['dotted-panda', 'dotted-dragon'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['中国', 'china', '気候', '環境', 'エネルギー', '自然', '災害', '水', '農業', '脱炭素'], palette: ['#f1d035', '#e44b34', '#1f66a8', '#121212', '#fff8e7', '#44b88c'], scenes: ['dotted-great-wall', 'dotted-river'] }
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

export function buildCnJpSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => japanRelevanceChina(article) > 0);
  if (!lead) throw new Error('NO_JAPAN_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, CN_JP_THEMES, seed);
  const { motifs, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...CN_JP_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...baseTheme,
      motif: motifs[seed % motifs.length],
      ornamentCount: 18 + (seed % 12),
      glaze: 0.74 + ((seed >>> 5) % 18) / 100,
      porcelainDensity: 0.58 + ((seed >>> 9) % 34) / 100
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}

export function buildJpCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceJapan(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, JP_CN_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...JP_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'この記事には要約がありません。', url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      dotDensity: 0.58 + ((seed >>> 4) % 32) / 100,
      fieldCount: 9 + (seed % 6),
      dotSize: 28 + (seed % 15),
      waveStrength: 0.45 + ((seed >>> 8) % 45) / 100,
      borderDots: 18 + (seed % 12)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}
