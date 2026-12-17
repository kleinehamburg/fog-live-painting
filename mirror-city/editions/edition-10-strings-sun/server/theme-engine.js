import { hashString } from '../../../shared/deterministic.js';
import { CN_EG_PROFILE, EG_CN_PROFILE } from './profiles.js';
import { chinaRelevanceEgypt, egyptRelevanceChina } from './relevance.js';

const CN_EG_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['埃及政府', '埃及总统', '塞西', '外交', '中埃', '议会', '开罗', '阿盟', '阿拉伯'], palette: ['#1f4b57', '#7d9b8d', '#d7c7a2', '#f1ead7', '#b26743', '#26363d'], scenes: ['pyramids-mist', 'cairo-waters', 'temple-stream'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['贸易', '投资', '出口', '进口', '企业', '市场', '苏伊士', '运河', '能源', '旅游'], palette: ['#234f5a', '#82a093', '#d4c199', '#f3ecda', '#ae6544', '#293940'], scenes: ['suez-current', 'pyramids-mist', 'oasis-strings'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['科技', '人工智能', '机器人', '能源', '航天', '制造', '高铁', '新能源', '太阳能'], palette: ['#204d5b', '#819f92', '#d7c59a', '#f3ecd9', '#b16a43', '#26383f'], scenes: ['solar-dunes', 'suez-current', 'cairo-waters'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['社会', '民众', '教育', '人口', '城市', '生活', '旅游', '文化', '足球'], palette: ['#224e58', '#84a295', '#d5c39d', '#f2ead6', '#b06842', '#283a40'], scenes: ['cairo-waters', 'nile-gorges', 'oasis-strings'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['文化', '艺术', '电影', '音乐', '历史', '博物馆', '旅游', '金字塔', '文明'], palette: ['#235059', '#7f9e90', '#d8c59b', '#f4ecd9', '#b46942', '#25383f'], scenes: ['pyramids-mist', 'temple-stream', 'nile-gorges'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['气候', '环境', '能源', '农业', '海洋', '灾害', '干旱', '沙漠', '尼罗河', '绿色'], palette: ['#1e4e5b', '#83a396', '#d6c39b', '#f2ebd8', '#af6842', '#263b42'], scenes: ['nile-gorges', 'oasis-strings', 'solar-dunes'] }
];

const EG_CN_THEMES = [
  { id: 'politics', label: 'Politics & Diplomacy', keywords: ['china', 'chinese', 'beijing', 'xi jinping', 'taiwan', 'hong kong', 'diplomacy', 'relations', 'الصين', 'بكين', 'الدبلوماسية'], palette: ['#1c6a7a', '#e2ad3e', '#c56b32', '#f3e5c3', '#355f54', '#7a3f2a'], scenes: ['dragon-sun', 'great-wall-dunes', 'temple-skyline'] },
  { id: 'economy', label: 'Economy & Trade', keywords: ['economy', 'trade', 'investment', 'exports', 'imports', 'companies', 'market', 'industry', 'الاقتصاد', 'التجارة', 'الاستثمار'], palette: ['#1b6a7b', '#dfaa3e', '#c96c31', '#f4e7c6', '#386457', '#793e2b'], scenes: ['nile-barge', 'great-wall-dunes', 'temple-skyline'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['technology', 'artificial intelligence', 'semiconductors', 'electric vehicles', 'robotics', 'energy', 'التكنولوجيا', 'الطاقة'], palette: ['#1c687c', '#e0ac40', '#c66d34', '#f3e6c7', '#365f52', '#76412d'], scenes: ['temple-skyline', 'nile-barge', 'dragon-sun'] },
  { id: 'society', label: 'Society & Daily Life', keywords: ['society', 'population', 'education', 'city', 'tourism', 'culture', 'sport', 'المجتمع', 'الثقافة', 'السياحة'], palette: ['#1b697a', '#e2ae3f', '#c76b32', '#f3e5c4', '#365f53', '#7b402b'], scenes: ['pyramids-pagoda', 'dragon-sun', 'great-wall-dunes'] },
  { id: 'culture', label: 'Culture & Media', keywords: ['culture', 'cinema', 'music', 'art', 'tradition', 'food', 'tea', 'dragon', 'الثقافة', 'الفن', 'التقاليد'], palette: ['#1d6a7a', '#e3ae3e', '#c96a31', '#f5e8c7', '#376255', '#7b402c'], scenes: ['dragon-sun', 'pyramids-pagoda', 'temple-skyline'] },
  { id: 'climate', label: 'Climate & Environment', keywords: ['climate', 'environment', 'energy', 'nature', 'water', 'agriculture', 'green', 'المناخ', 'البيئة', 'الطاقة'], palette: ['#1e6d7a', '#dfaa3e', '#c46c34', '#f2e5c7', '#386253', '#783f2c'], scenes: ['great-wall-dunes', 'pyramids-pagoda', 'nile-barge'] }
];

const normalize = (value) => String(value || '').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();

function choose(article, themes, seed) {
  const text = normalize(`${article.title} ${article.summary}`);
  let best = { theme: themes[seed % themes.length], matches: [], score: 0 };
  for (const theme of themes) {
    const matches = theme.keywords.filter((keyword) => text.includes(normalize(keyword)));
    if (matches.length > best.score) best = { theme, matches, score: matches.length };
  }
  return best;
}

function hasArabic(value) {
  return /[\u0600-\u06FF]/.test(String(value || ''));
}

export function buildCnEgSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => egyptRelevanceChina(article) > 0);
  if (!lead) throw new Error('NO_EGYPT_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, CN_EG_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  return {
    version: 1,
    ...CN_EG_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      mountainCount: 5 + (seed % 4),
      waterfallCount: 2 + (seed % 3),
      rippleCount: 18 + (seed % 13),
      guzhengSeed: seed % 900000,
      guzhengTempo: 72 + (seed % 25)
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}

export function buildEgCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceEgypt(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, EG_CN_THEMES, seed);
  const { scenes, ...baseTheme } = picked.theme;
  const summaryFallback = hasArabic(lead.title) ? 'لا يوجد ملخص متاح لهذا التقرير.' : 'No summary is available for this report.';
  return {
    version: 1,
    ...EG_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || summaryFallback, url: lead.url },
    theme: {
      ...baseTheme,
      scene: scenes[seed % scenes.length],
      columnCount: 4 + (seed % 4),
      reliefCount: 18 + (seed % 11),
      sunSize: Math.round((0.72 + ((seed >>> 4) % 20) / 100) * 100) / 100,
      goldLevel: Math.round((0.62 + ((seed >>> 7) % 24) / 100) * 100) / 100
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}
