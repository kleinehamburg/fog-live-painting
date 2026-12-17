const CHINA_AFRICA = ['非洲', '非盟', '非洲联盟', '中非', '南非', '肯尼亚', '尼日利亚', '埃及', '埃塞俄比亚', '坦桑尼亚', '加纳', '阿尔及利亚', '摩洛哥', '卢旺达', '刚果', '赞比亚', '津巴布韦', '乌干达', '安哥拉', '莫桑比克', '马达加斯加', '苏丹', '索马里', '塞内加尔', '科特迪瓦', '喀麦隆', '马里', '布基纳法索', '几内亚', '纳米比亚', '博茨瓦纳', '毛里求斯', '塞舌尔', '吉布提', '厄立特里亚', '非洲国家', '非洲大陆', '非洲之角', '萨赫勒'];
const AFRICA_CHINA = ['china', 'chinese', 'beijing', 'xi jinping', 'taiwan', 'hong kong', 'shanghai', 'shenzhen', 'belt and road', 'renminbi'];
const AFRICA_CONTEXT = ['africa', 'african', 'nigeria', 'kenya', 'south africa', 'ghana', 'ethiopia', 'tanzania', 'uganda', 'rwanda', 'zambia', 'zimbabwe', 'angola', 'mozambique', 'namibia', 'botswana', 'senegal', 'ivory coast', 'côte d’ivoire', 'cameroon', 'morocco', 'algeria', 'egypt', 'sudan', 'somalia', 'djibouti', 'mauritius', 'seychelles', 'lesotho', 'eswatini', 'malawi'];

const normalize = (value) => String(value || '').toLowerCase();
const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export const africaRelevanceChina = (article) => hits(normalize(article?.title), CHINA_AFRICA) * 8 + hits(normalize(article?.summary), CHINA_AFRICA) * 2;
export function chinaRelevanceAfrica(article) {
  const title = normalize(article?.title), summary = normalize(article?.summary);
  const china = hits(title, AFRICA_CHINA) * 8 + hits(summary, AFRICA_CHINA) * 2;
  if (china <= 0) return 0;
  const context = hits(title, AFRICA_CONTEXT) * 2 + hits(summary, AFRICA_CONTEXT);
  return china + context;
}

export const isAfricaRelatedChinaArticle = (article) => africaRelevanceChina(article) > 0;
export const isChinaRelatedAfricaArticle = (article) => chinaRelevanceAfrica(article) > 0;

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
