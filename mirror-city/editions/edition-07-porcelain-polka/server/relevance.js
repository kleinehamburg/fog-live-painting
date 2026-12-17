const JAPAN_CN = ['日本', '日方', '东京', '中日', '日本首相', '日本政府', '日本经济', '日本央行', '日元', '自卫队', '冲绳', '大阪', '京都', '丰田', '索尼', '本田', '日产', '福岛', '北海道', '九州', '琉球', '日企', '日本企业', '日本媒体', '日媒'];
const CHINA_JP_STRONG = ['習近平', '台湾', '香港', '北京', '上海', '深圳', '中国政府', '中国企業', '中国経済', '日中', '南シナ海', '中国軍', '中国海警', '中国共産党', '中国当局', '訪中', '米中', 'china', 'chinese', 'beijing', 'xi jinping', 'taiwan'];

const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;
const hasChina = (text) => text.includes('中国') && !text.includes('中国地方');

export const japanRelevanceChina = (article) => hits(normalize(article?.title), JAPAN_CN) * 8 + hits(normalize(article?.summary), JAPAN_CN) * 2;
export function chinaRelevanceJapan(article) {
  const title = normalize(article?.title), summary = normalize(article?.summary);
  const strong = hits(title, CHINA_JP_STRONG) * 8 + hits(summary, CHINA_JP_STRONG) * 2;
  return strong + (hasChina(title) ? 6 : 0) + (hasChina(summary) ? 2 : 0);
}

export const isJapanRelatedChinaArticle = (article) => japanRelevanceChina(article) > 0;
export const isChinaRelatedJapanArticle = (article) => chinaRelevanceJapan(article) > 0;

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
