const PLACES = ['China', 'Chinese', 'Beijing', 'Shanghai', 'Shenzhen', 'Guangzhou', 'Chengdu', 'Hong Kong', 'Taiwan', 'Xinjiang', 'Tibet'];
const INSTITUTIONS = ['Chinese government', 'Communist Party', 'Xi Jinping', 'State Council', 'Politburo', 'People’s Bank of China', 'Ministry of Foreign Affairs'];
const TOPICS = ['China trade', 'China economy', 'China tech', 'China tariff', 'China military', 'China climate', 'China property', 'China EV', 'China supply chain'];

const hits = (text, terms) => terms.filter((term) => text.includes(term.toLowerCase())).length;

export function chinaRelevance(article) {
  const title = String(article?.title || '').toLowerCase();
  const summary = String(article?.summary || '').toLowerCase();
  const text = `${title} ${summary}`;
  let score = hits(title, PLACES) * 8 + hits(summary, PLACES) * 2;
  score += hits(title, INSTITUTIONS) * 10 + hits(summary, INSTITUTIONS) * 3;
  score += hits(title, TOPICS) * 6 + hits(summary, TOPICS) * 2;
  if (/china|chinese/i.test(title)) score += 6;
  if (!score && !/(china|chinese)/.test(text)) return 0;
  if (!score && /markets?|stocks?/i.test(text)) return 0;
  return score || 1;
}

export function isChinaRelatedArticle(article) {
  return chinaRelevance(article) > 0;
}

export const filterChinaArticles = (articles) => Array.isArray(articles) ? articles.filter(isChinaRelatedArticle) : [];
