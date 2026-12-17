const SPAIN_CN_STRONG = ['西班牙', '西媒', '中西', '桑切斯', '西班牙政府', '西班牙首相', '西班牙经济', '西班牙企业', '加泰罗尼亚', '弗拉门戈', '高迪', '橄榄油', '葡萄酒', '西班牙语', '西班牙王室', '西班牙人民党'];
const SPAIN_CN_PLACES = ['马德里', '巴塞罗那', '塞维利亚', '瓦伦西亚', '毕尔巴鄂'];
const CHINA_ES_STRONG = ['china', 'chino', 'pekin', 'xi jinping', 'taiwan', 'hong kong', 'shanghai', 'shenzhen', 'gobierno chino', 'economia china', 'empresas chinas', 'china-ue', 'mar de china', 'beijing'];
const SPANISH_CUES = [' el ', ' la ', ' los ', ' las ', ' del ', ' de ', ' que ', ' no ', ' con ', ' por ', ' para ', ' una ', ' un ', ' y ', ' en ', ' se ', ' su ', ' al ', ' como ', ' más ', ' sobre ', ' entre ', ' nuevo ', ' nueva ', ' gobierno ', ' economía ', ' mercados ', ' bolsa ', ' empresas ', ' presidente ', ' ministra ', ' ministro ', ' acuerdo ', ' comercio ', ' inversión ', ' crecimiento ', ' conflicto ', ' seguridad ', ' defensa ', ' cumbre ', ' visita ', ' china ', ' chino ', ' española ', ' español ', ' relaciones ', ' cooperación ', ' exportaciones ', ' importaciones ', ' inversiones ', ' tecnología '];
const ENGLISH_CUES = [' the ', ' of ', ' and ', ' with ', ' from ', ' results ', ' market ', ' markets ', ' stock ', ' said ', ' will ', ' has ', ' have ', ' trade ', ' confirms ', ' further ', ' extension ', ' between ', ' growth ', ' investment ', ' companies '];

const stripAccents = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const normalize = (value) => stripAccents(value).toLowerCase();
const hasTerm = (text, term) => {
  const t = normalize(term);
  if (t === 'china') return /\bchina\b/.test(text);
  if (t === 'chino') return /\bchin[oa]s?\b/.test(text);
  return text.includes(t);
};
const hits = (text, terms) => terms.filter((term) => hasTerm(text, term)).length;

export const spainRelevanceChina = (article) => {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hits(title, SPAIN_CN_STRONG) * 8 + hits(summary, SPAIN_CN_STRONG) * 2
    + hits(title, SPAIN_CN_PLACES) * 3 + hits(summary, SPAIN_CN_PLACES);
};

function spanishLanguageBias(article) {
  const rawTitle = ` ${normalize(article?.title)} `;
  const rawSummary = ` ${normalize(article?.summary)} `;
  const title = ` ${stripAccents(rawTitle)} `;
  const summary = ` ${stripAccents(rawSummary)} `;
  const normalizedCues = SPANISH_CUES.map((cue) => ` ${stripAccents(cue).trim()} `);
  const englishCues = ENGLISH_CUES.map((cue) => ` ${stripAccents(cue).trim()} `);
  const spanishHits = normalizedCues.filter((cue) => title.includes(cue) || summary.includes(cue)).length;
  const englishHits = englishCues.filter((cue) => title.includes(cue) || summary.includes(cue)).length;
  return Math.max(-12, Math.min(18, spanishHits * 3 - englishHits * 2));
}

export function chinaRelevanceSpain(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  const base = hits(title, CHINA_ES_STRONG) * 8 + hits(summary, CHINA_ES_STRONG) * 2;
  return base > 0 ? base + spanishLanguageBias(article) : 0;
}

export const isSpainRelatedChinaArticle = (article) => spainRelevanceChina(article) > 0;
export const isChinaRelatedSpainArticle = (article) => chinaRelevanceSpain(article) > 0;

export function rankRelevant(articles, score) {
  const now = Date.now();
  const fresh = (article) => {
    if (!article.publishedAt) return 0;
    const days = (now - Date.parse(article.publishedAt)) / 86400000;
    return days <= 2 ? 32 : days <= 7 ? 18 : days <= 30 ? 2 : -45;
  };
  return [...articles]
    .filter((article) => score(article) > 0)
    .sort((a, b) => (score(b) * 2 + fresh(b)) - (score(a) * 2 + fresh(a)) || Date.parse(b.publishedAt || 0) - Date.parse(a.publishedAt || 0));
}
