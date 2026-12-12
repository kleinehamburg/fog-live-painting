import { hashString } from '../shared/deterministic.js';
import { MIRROR_CITY_PROFILE } from '../shared/profile.js';
import { filterUsArticles, US_POLICY_TERMS } from './us-filter.js';

const PALETTES = {
  politics: ['#5c6a6c', '#9b6b4f', '#ddd3bd', '#2d3537'],
  finance: ['#52666d', '#a3764d', '#d9d0be', '#263337'],
  technology: ['#5f7478', '#8b7356', '#d8dfd7', '#293638'],
  industry: ['#67716f', '#9b6048', '#d6cdb9', '#2e3432'],
  society: ['#667269', '#9b5e50', '#dbd2c0', '#303634'],
  diplomacy: ['#5a6971', '#8a6f4f', '#d8d2c3', '#293338'],
  climate: ['#62766d', '#a06b47', '#ddd4c0', '#2c3734'],
  culture: ['#6d6670', '#9f6e50', '#ded1b9', '#333036']
};

const THEME_DEFINITIONS = [
  {
    id: 'federal-politics', label: 'Federal Politics', category: 'politics', inkMood: 'heavy-upright', compositionBias: 'central-axis', strokePattern: ['long-vertical', 'ink-block', 'red-seal', 'dry-edge'],
    district: 'Meridian Federal District', hero: 'civic-hearing-hall',
    keywords: ['白宫', '国会', '总统', '选举', '最高法院', '政府', '共和党', '民主党', '特朗普', '拜登', '听证', '法案', '政治'],
    supporting: ['courthouse', 'media-plaza', 'security-perimeter', 'press-room'],
    people: ['official', 'journalist', 'lawyer', 'resident'],
    traffic: ['black-sedan', 'news-van', 'bus'],
    activities: ['hearing', 'press-standup', 'protest', 'commuting'],
    motif: ['column', 'microphone']
  },
  {
    id: 'economy-finance', label: 'Markets & the Fed', category: 'finance', inkMood: 'dense-fast', compositionBias: 'diagonal-flow', strokePattern: ['diagonal-line', 'dense-tower-wash', 'short-dash', 'exchange-node'],
    district: 'Kestrel Financial Core', hero: 'exchange-briefing-room',
    keywords: ['美联储', '通胀', '股市', '美股', '关税', '贸易', '就业', '利率', '华尔街', '美元', '经济'],
    supporting: ['exchange-floor', 'glass-tower', 'media-tower', 'transit-station'],
    people: ['analyst', 'trader', 'journalist', 'commuter'],
    traffic: ['taxi', 'black-sedan', 'bus'],
    activities: ['market-watch', 'press-standup', 'commuting', 'trading'],
    motif: ['ticker', 'graph']
  },
  {
    id: 'technology-platforms', label: 'Platform Regulation Hearing', category: 'technology', inkMood: 'open-precise', compositionBias: 'grid', strokePattern: ['thin-grid', 'geometric-dot', 'reserved-paper', 'cool-wash'],
    district: 'Meridian Innovation Campus', hero: 'data-center-hearing',
    keywords: ['人工智能', '芯片', '平台', '数据中心', '硅谷', '算法', '科技', '机器人', '社交媒体'],
    supporting: ['data-center', 'glass-lab', 'transit-station', 'media-plaza'],
    people: ['engineer', 'journalist', 'lawmaker', 'student'],
    traffic: ['shuttle', 'rideshare', 'news-van'],
    activities: ['hearing', 'product-demo', 'press-standup', 'commuting'],
    motif: ['circuit', 'camera']
  },
  {
    id: 'industry-infrastructure', label: 'Ports & Supply Chains', category: 'industry', inkMood: 'heavy-dry', compositionBias: 'river-led', strokePattern: ['dry-brush', 'rail-line', 'crane-outline', 'cargo-dot'],
    district: 'Harborline Industrial Park', hero: 'port-logistics-hub',
    keywords: ['港口', '铁路', '工厂', '供应链', '汽车', '能源', '制造业', '物流', '罢工'],
    supporting: ['warehouse', 'rail-yard', 'port-crane', 'repair-yard'],
    people: ['worker', 'engineer', 'trucker', 'official'],
    traffic: ['delivery-van', 'freight-truck', 'train'],
    activities: ['loading', 'repair-work', 'commuting', 'labor-meeting'],
    motif: ['container', 'rail']
  },
  {
    id: 'society-rights', label: 'Courts & Communities', category: 'society', inkMood: 'scattered-soft', compositionBias: 'radial', strokePattern: ['people-dot', 'broken-edge', 'open-square', 'wet-shadow'],
    district: 'Meridian Main Street', hero: 'community-courthouse',
    keywords: ['移民', '枪击', '种族', '教育', '医疗', '住房', '法院', '抗议', '民权', '社区'],
    supporting: ['school', 'clinic', 'community-center', 'courthouse'],
    people: ['resident', 'teacher', 'doctor', 'lawyer'],
    traffic: ['bus', 'rideshare', 'bicycle'],
    activities: ['community-meeting', 'court-hearing', 'school-day', 'commuting'],
    motif: ['bench', 'banner']
  },
  {
    id: 'diplomacy-security', label: 'Diplomacy & Security', category: 'diplomacy', inkMood: 'upright-restrained', compositionBias: 'central-axis', strokePattern: ['long-axis', 'banner-stroke', 'thin-perimeter', 'seal-dot'],
    district: 'Meridian Federal District', hero: 'international-media-center',
    keywords: ['外交', '国务院', '制裁', '同盟', '国际会议', '国防部', '五角大楼', '军演', '大使', '导弹', '军售', '武器', '防务'],
    supporting: ['state-office', 'security-perimeter', 'media-plaza', 'transit-station'],
    people: ['diplomat', 'official', 'journalist', 'guard'],
    traffic: ['black-sedan', 'news-van', 'bus'],
    activities: ['briefing', 'press-standup', 'security-check', 'commuting'],
    motif: ['map', 'camera']
  },
  {
    id: 'climate-disaster', label: 'Climate & Infrastructure', category: 'climate', inkMood: 'wet-diffuse', compositionBias: 'river-led', strokePattern: ['bleed', 'water-stain', 'broken-stroke', 'splatter'],
    district: 'Northbank River Park', hero: 'emergency-operations-center',
    keywords: ['山火', '飓风', '洪水', '电网', '气候', '灾害', '龙卷风', '干旱', '救援'],
    supporting: ['emergency-center', 'pump-station', 'river-walk', 'repair-yard'],
    people: ['rescuer', 'engineer', 'resident', 'official'],
    traffic: ['utility-truck', 'bus', 'news-van'],
    activities: ['repair-work', 'emergency-drill', 'park-walk', 'commuting'],
    motif: ['wave', 'power-line']
  },
  {
    id: 'culture-media', label: 'Culture & Media', category: 'culture', inkMood: 'flowing-expressive', compositionBias: 'diagonal-flow', strokePattern: ['curved-line', 'crowd-dot', 'light-wash', 'banner-stroke'],
    district: 'Meridian Main Street', hero: 'media-arts-pavilion',
    keywords: ['好莱坞', '体育', '传媒', '娱乐', '电影', '音乐', '艺术', '媒体', '剧院'],
    supporting: ['theater', 'media-plaza', 'bookstore', 'transit-station'],
    people: ['artist', 'journalist', 'student', 'visitor'],
    traffic: ['taxi', 'bus', 'bicycle'],
    activities: ['performance', 'press-standup', 'gallery-walk', 'commuting'],
    motif: ['screen', 'spotlight']
  }
];

const normalizeTitle = (title) => String(title || '').replace(/[\s\p{P}\p{S}]/gu, '');

function countUsTerms(text) {
  return US_POLICY_TERMS.reduce((count, term) => count + (String(text).includes(term) ? 1 : 0), 0);
}

function scoreArticle(article, day) {
  const text = `${article.title || ''} ${article.summary || ''}`;
  const usScore = countUsTerms(text) * 3;
  let recencyBonus = -20;
  if (article.publishedAt) {
    const dayStart = Date.parse(`${day}T00:00:00+08:00`);
    const published = Date.parse(article.publishedAt);
    if (Number.isFinite(dayStart) && Number.isFinite(published)) {
      const ageDays = Math.max(0, Math.floor((dayStart - published) / 86_400_000));
      recencyBonus = Math.max(-120, 18 - ageDays * 3);
    }
  }
  const positionBonus = Math.max(0, 3 - Number(article.position || 0)) * 0.25;
  return usScore + recencyBonus + positionBonus;
}

export function selectLeadArticle(articles, day) {
  const usArticles = filterUsArticles(articles);
  if (!usArticles.length) return null;
  const unique = new Map();
  for (const article of usArticles) {
    const key = normalizeTitle(article.title);
    if (key && !unique.has(key)) unique.set(key, article);
  }
  return [...unique.values()]
    .map((article) => ({ article, score: scoreArticle(article, day), tie: hashString(`${day}:${article.title}`) }))
    .sort((a, b) => b.score - a.score || a.tie - b.tie)[0]?.article || null;
}

export function extractTheme(article, seed) {
  const title = article.title || '';
  const summary = article.summary || '';
  let best = null;
  for (const definition of THEME_DEFINITIONS) {
    const titleTerms = definition.keywords.filter((term) => title.includes(term));
    const summaryTerms = definition.keywords.filter((term) => summary.includes(term));
    const score = titleTerms.length * 3 + summaryTerms.length;
    if (!best || score > best.score) best = { definition, titleTerms, summaryTerms, score };
  }
  const fallback = !best || best.score === 0;
  const definition = fallback ? THEME_DEFINITIONS[hashString(`${title}:${seed}`) % THEME_DEFINITIONS.length] : best.definition;
  return {
    ...definition,
    palette: PALETTES[definition.category],
    reasoning: {
      matchedTitleTerms: fallback ? [] : best.titleTerms,
      matchedSummaryTerms: fallback ? [] : best.summaryTerms,
      categoryScore: fallback ? 0 : best.score,
      fallback
    }
  };
}

export function buildWorldSnapshot({ articles, day, now, errors = [], status = 'live' }) {
  const lead = selectLeadArticle(articles, day);
  if (!lead) throw new Error('NO_US_ARTICLES');
  const seed = hashString(`${day}:${lead.title}:${lead.sourceName}`);
  const extracted = extractTheme(lead, seed);
  const { reasoning, ...theme } = extracted;
  return {
    version: 2,
    status,
    day,
    ...MIRROR_CITY_PROFILE,
    generatedAt: now.toISOString(),
    fetchedAt: now.toISOString(),
    source: { name: lead.sourceName, url: lead.sourceUrl, publishedAt: lead.publishedAt ?? null },
    article: {
      title: lead.title,
      summary: lead.summary || '该报道暂未提供摘要，城市依据标题中的美国议题元素生成。',
      url: lead.url
    },
    theme,
    reasoning,
    seed,
    sourceErrors: errors
  };
}

export { PALETTES, THEME_DEFINITIONS };
