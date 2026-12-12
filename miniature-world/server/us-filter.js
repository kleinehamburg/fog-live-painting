const PLACE_TERMS = [
  '美国', '美方', '全美', '华盛顿', '白宫', '国会', '五角大楼', '纽约', '加州',
  '得州', '硅谷', '底特律', '休斯敦', '洛杉矶', '芝加哥', '波士顿', '西雅图', '佛罗里达'
];

const INSTITUTION_TERMS = [
  '美国政府', '美联储', '最高法院', '国务院', '国防部', '共和党', '民主党',
  '特朗普', '拜登'
];

const POLICY_TERMS = [
  '美国科技', '美国芯片', '美国大选', '美国枪击', '美国移民', '美国关税',
  '美国港口', '美国铁路', '美股', '华尔街'
];

export const US_POLICY_TERMS = [...new Set([...PLACE_TERMS, ...INSTITUTION_TERMS, ...POLICY_TERMS])];

export function isUsRelatedArticle(article) {
  const text = `${article?.title || ''} ${article?.summary || ''}`;
  const hasSubject = [...PLACE_TERMS, ...INSTITUTION_TERMS].some((term) => text.includes(term));
  const hasPolicy = POLICY_TERMS.some((term) => text.includes(term));
  return hasSubject || (hasPolicy && /美国|美方|华尔街|美股/.test(text));
}

export function filterUsArticles(articles) {
  return Array.isArray(articles) ? articles.filter(isUsRelatedArticle) : [];
}
