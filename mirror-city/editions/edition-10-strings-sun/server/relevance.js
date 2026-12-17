const EGYPT_CN_STRONG = ['埃及', '埃方', '中埃', '塞西', '埃及政府', '埃及总统', '埃及经济', '埃及企业', '埃及镑', '埃及军方', '埃及议会', '尼罗河', '金字塔', '苏伊士运河', '卢克索', '阿斯旺', '爱资哈尔'];
const EGYPT_CN_PLACES = ['开罗', '亚历山大', '苏伊士', '沙姆沙伊赫', '红海'];
const CHINA_EG_STRONG = ['china', 'chinese', 'beijing', 'xi jinping', 'taiwan', 'hong kong', 'shanghai', 'shenzhen', 'belt and road', 'chinese investment', 'chinese companies', 'chinese banks', 'chinese economy', 'الصين', 'الصيني', 'الصينية', 'بكين', 'شي جين بينغ', 'تايوان', 'هونغ كونغ', 'شنغهاي', 'شنتشن', 'الحزام والطريق', 'الاستثمار الصيني', 'الشركات الصينية'];

const stripArabic = (value) => String(value || '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و')
  .replace(/ئ/g, 'ي');
const normalize = (value) => stripArabic(value).toLowerCase();
const hasTerm = (text, term) => {
  const t = normalize(term);
  if (t === 'china') return /\bchina\b/.test(text);
  if (t === 'chinese') return /\bchinese\b/.test(text);
  return text.includes(t);
};
const hits = (text, terms) => terms.filter((term) => hasTerm(text, term)).length;

export function egyptRelevanceChina(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  return hits(title, EGYPT_CN_STRONG) * 8 + hits(summary, EGYPT_CN_STRONG) * 2
    + hits(title, EGYPT_CN_PLACES) * 3 + hits(summary, EGYPT_CN_PLACES);
}

export function chinaRelevanceEgypt(article) {
  const title = normalize(article?.title);
  const summary = normalize(article?.summary);
  const base = hits(title, CHINA_EG_STRONG) * 8 + hits(summary, CHINA_EG_STRONG) * 2;
  if (base <= 0) return 0;
  const raw = `${article?.title || ''} ${article?.summary || ''}`;
  const arabicBonus = /[\u0600-\u06FF]/.test(raw) ? 4 : 0;
  return base + arabicBonus;
}

export const isEgyptRelatedChinaArticle = (article) => egyptRelevanceChina(article) > 0;
export const isChinaRelatedEgyptArticle = (article) => chinaRelevanceEgypt(article) > 0;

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
