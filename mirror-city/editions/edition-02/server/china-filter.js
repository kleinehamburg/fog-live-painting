const PLACES = ['China', 'Chinese', 'Beijing', 'Shanghai', 'Shenzhen', 'Guangzhou', 'Chengdu', 'Hong Kong', 'Taiwan', 'Xinjiang', 'Tibet'];
const INSTITUTIONS = ['Chinese government', 'Communist Party', 'Xi Jinping', 'State Council', 'Politburo', 'People’s Bank of China', 'Ministry of Foreign Affairs'];
const TOPICS = ['China trade', 'China economy', 'China tech', 'China tariff', 'China military', 'China climate', 'China property', 'China EV', 'China supply chain'];
export function isChinaRelatedArticle(article) {
  const text = `${article?.title || ''} ${article?.summary || ''}`;
  if (PLACES.some((term) => text.includes(term)) || INSTITUTIONS.some((term) => text.includes(term)) || TOPICS.some((term) => text.includes(term))) return true;
  return /(China|Chinese)/.test(text) && !/markets?|stocks?/i.test(text);
}
export const filterChinaArticles = (articles) => Array.isArray(articles) ? articles.filter(isChinaRelatedArticle) : [];
