const ITALY_CN = ['意大利', '意方', '罗马', '米兰', '中意', '梅洛尼', '意大利政府', '意大利总理', '意大利经济', '意大利央行', '欧元', '威尼斯', '佛罗伦萨', '那不勒斯', '都灵', '意甲', '意大利队', '意大利企业', '法拉利', '菲亚特', '普拉达', '古驰', '意大利设计', '意大利时尚'];
const CHINA_IT_STRONG = ['cinese', 'pechino', 'xi jinping', 'taiwan', 'hong kong', 'shanghai', 'shenzhen', 'governo cinese', 'economia cinese', 'aziende cinesi', 'cina-ue', 'mar cinese meridionale', 'china', 'chinese', 'beijing'];
const ITALIAN_CUES = [' lo ', ' la ', ' gli ', ' le ', ' del ', ' della ', ' dei ', ' delle ', ' che ', ' non ', ' con ', ' per ', ' tra ', ' fra ', ' nel ', ' nella ', ' al ', ' alla ', ' alle ', ' di ', ' e ', ' è ', ' sono ', ' ha ', ' hanno ', ' questo ', ' questa ', ' nuovo ', ' nuova ', ' accordo ', ' governo ', ' economia ', ' mercato ', ' mercati ', ' borse ', ' vertice ', ' incontro ', ' visita ', ' presidente ', ' ministro ', ' cinese ', ' cinesi ', ' italia ', ' italiano ', ' italiana ', ' accoglie ', ' chiusure ', ' contrastate ', ' esportare ', ' dazi ', ' sicurezza ', ' proroga ', ' tregua ', ' disgelo ', ' produzione ', ' crescita ', ' investimenti ', ' aziende '];
const ENGLISH_CUES = [' the ', ' of ', ' and ', ' with ', ' from ', ' results ', ' stock ', ' markets ', ' mixed ', ' down ', ' up ', ' cent ', ' said ', ' will ', ' has ', ' have ', ' trade ', ' confirms ', ' further ', ' extension ', ' between '];

const normalize = (value) => String(value || '').toLowerCase();
const hasTerm = (text, term) => {
  const t = term.toLowerCase();
  if (t === 'cina' || t === 'china') return new RegExp(`\\b${t}\\b`, 'i').test(text);
  return text.includes(t);
};
const hits = (text, terms) => terms.filter((term) => hasTerm(text, term)).length;

export const italyRelevanceChina = (article) => hits(normalize(article?.title), ITALY_CN) * 8 + hits(normalize(article?.summary), ITALY_CN) * 2;
function italianLanguageBias(article) {
  const title = ` ${normalize(article?.title)} `;
  const summary = ` ${normalize(article?.summary)} `;
  const italianHits = ITALIAN_CUES.filter((cue) => title.includes(cue) || summary.includes(cue)).length;
  const englishHits = ENGLISH_CUES.filter((cue) => title.includes(cue) || summary.includes(cue)).length;
  return Math.max(-12, Math.min(18, italianHits * 3 - englishHits * 2));
}

export function chinaRelevanceItaly(article) {
  const title = normalize(article?.title), summary = normalize(article?.summary);
  const base = hits(title, CHINA_IT_STRONG) * 8 + hits(summary, CHINA_IT_STRONG) * 2
    + (hasTerm(title, 'cina') ? 6 : 0) + (hasTerm(summary, 'cina') ? 2 : 0);
  return base > 0 ? base + italianLanguageBias(article) : 0;
}

export const isItalyRelatedChinaArticle = (article) => italyRelevanceChina(article) > 0;
export const isChinaRelatedItalyArticle = (article) => chinaRelevanceItaly(article) > 0;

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
