import { hashString } from '../../../shared/deterministic.js';
import { CN_AF_PROFILE, AF_CN_PROFILE } from './profiles.js';
import { africaRelevanceChina, chinaRelevanceAfrica } from './relevance.js';

const CN_AF_THEMES = [
  { id: 'diplomacy', label: 'Diplomacy & South–South Ties', keywords: ['中非', '非盟', '非洲联盟', '外交', '峰会', '论坛', '访问', '大使'], palette: ['#1d1a17', '#4d463d', '#9d3b2c', '#b88a4f', '#f2e7d0'], motif: 'campus-drum', glyphs: ['中非', '对话', '同行', '共生'] },
  { id: 'infrastructure', label: 'Infrastructure & Connectivity', keywords: ['铁路', '公路', '港口', '电站', '基建', '桥梁', '一带一路', '项目', '航空', '航线', '机场', '复航', '交通', '通信'], palette: ['#1c1d1b', '#4d4a42', '#a13c2d', '#b58b52', '#f1e6cf'], motif: 'railway-bridge', glyphs: ['非洲', '通途', '合作', '远方'] },
  { id: 'economy', label: 'Trade & Investment', keywords: ['贸易', '投资', '出口', '进口', '企业', '市场', '矿产', '能源', '经济', '金融', '银行', '发展'], palette: ['#201b17', '#53483c', '#973c2f', '#be8f4c', '#f3e8d1'], motif: 'port-market', glyphs: ['贸易', '共赢', '市场', '丝路'] },
  { id: 'agriculture', label: 'Agriculture & Food', keywords: ['农业', '粮食', '种植', '灌溉', '丰收', '农场', '水稻', '棉花'], palette: ['#22201a', '#564d3d', '#9a3d2c', '#b9934d', '#f4ead2'], motif: 'baobab-river', glyphs: ['田野', '丰收', '水土', '民生'] },
  { id: 'society', label: 'Health, Education & Society', keywords: ['医疗', '医院', '教育', '学生', '培训', '疫苗', '民生', '文化'], palette: ['#1e1b1a', '#4c4541', '#9c3a30', '#b98b55', '#f2e6d2'], motif: 'campus-drum', glyphs: ['健康', '教育', '民心', '共享'] },
  { id: 'climate', label: 'Climate & Landscape', keywords: ['气候', '环境', '生态', '水资源', '绿色', '沙漠', '草原', '太阳能'], palette: ['#1c211e', '#464f48', '#994038', '#b88d52', '#f0e7d2'], motif: 'solar-savanna', glyphs: ['绿色', '草原', '未来', '和谐'] }
];

const AF_CN_THEMES = [
  { id: 'diplomacy', label: 'Diplomacy & Global South', keywords: ['China', 'Chinese', 'Beijing', 'diplomacy', 'summit', 'BRICS', 'Xi Jinping'], palette: ['#25130b', '#4b2815', '#824b24', '#c18745', '#e8c68d', '#8c3023'], scenes: ['palace-skyline', 'great-wall'], borders: ['diamonds', 'triangles'] },
  { id: 'trade', label: 'Trade & Investment', keywords: ['China', 'Chinese', 'trade', 'investment', 'exports', 'imports', 'market', 'minerals', 'infrastructure'], palette: ['#24120a', '#4d2914', '#895023', '#c98e4a', '#ecd09a', '#923124'], scenes: ['port-cranes', 'high-speed-rail'], borders: ['zigzag', 'diamonds'] },
  { id: 'technology', label: 'Technology & Industry', keywords: ['China', 'Chinese', 'technology', 'AI', 'electric vehicle', 'solar', 'battery', 'factory', 'industry'], palette: ['#22130d', '#482815', '#7e4c27', '#c38b4b', '#e6c58e', '#8e3325'], scenes: ['solar-fields', 'high-speed-rail'], borders: ['circles', 'diamonds'] },
  { id: 'society', label: 'Society & Culture', keywords: ['China', 'Chinese', 'culture', 'society', 'education', 'students', 'media', 'music', 'sport'], palette: ['#29160c', '#522c17', '#8a5226', '#cb9350', '#eed3a0', '#943425'], scenes: ['panda-bamboo', 'tea-market'], borders: ['triangles', 'zigzag'] },
  { id: 'climate', label: 'Climate & Agriculture', keywords: ['China', 'Chinese', 'climate', 'agriculture', 'food', 'green', 'energy', 'water', 'environment'], palette: ['#21160e', '#46301d', '#7c522c', '#bd8d50', '#e5cb98', '#87372a'], scenes: ['solar-fields', 'tea-market'], borders: ['circles', 'triangles'] },
  { id: 'security', label: 'Security & Regional Order', keywords: ['China', 'Chinese', 'Beijing', 'Taiwan', 'military', 'security', 'South China Sea', 'Hong Kong'], palette: ['#21120c', '#462817', '#7a4a26', '#bf8747', '#e4c38e', '#8f3025'], scenes: ['dragon-clouds', 'great-wall'], borders: ['zigzag', 'circles'] }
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

function uniqueChineseGlyphs(theme, matches) {
  const found = matches.filter((term) => /^[\u3400-\u9fff]{2,4}$/.test(term));
  return [...new Set([...found, ...theme.glyphs])].slice(0, 4);
}

export function buildCnAfSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => africaRelevanceChina(article) > 0);
  if (!lead) throw new Error('NO_AFRICA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, CN_AF_THEMES, seed);
  return {
    version: 1,
    ...CN_AF_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || '该报道暂无摘要。', url: lead.url },
    theme: {
      ...picked.theme,
      glyphs: uniqueChineseGlyphs(picked.theme, picked.matches),
      strokeCount: 36 + (seed % 17),
      dryBrush: 0.48 + ((seed >>> 4) % 38) / 100,
      sealWord: '镜城'
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}

export function buildAfCnSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = articles.find((article) => chinaRelevanceAfrica(article) > 0);
  if (!lead) throw new Error('NO_CHINA_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const picked = choose(lead, AF_CN_THEMES, seed);
  return {
    version: 1,
    ...AF_CN_PROFILE,
    status,
    day,
    generatedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt },
    article: { title: lead.title, summary: lead.summary || 'No summary was supplied for this report.', url: lead.url },
    theme: {
      ...picked.theme,
      scene: picked.theme.scenes[seed % picked.theme.scenes.length],
      borderPattern: picked.theme.borders[(seed >>> 3) % picked.theme.borders.length],
      reliefCount: 15 + (seed % 8),
      carvingDepth: 0.58 + ((seed >>> 4) % 36) / 100,
      herdSize: 12 + (seed % 5),
      lightAngle: -0.9 + ((seed >>> 8) % 60) / 100
    },
    reasoning: { matchedTerms: picked.matches, score: picked.score },
    seed,
    sourceErrors: errors
  };
}
