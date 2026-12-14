import { getRelation } from './zodiac.js';

const endDate = (term) => term.endDate ?? '9999-12-31';
const pairKey = (a, b) => [a, b].sort().join('|');

export function buildLeaderPairs(leadersA, leadersB) {
  const pairs = [];
  for (const leaderA of leadersA) {
    for (const leaderB of leadersB) {
      const start = leaderA.startDate > leaderB.startDate ? leaderA.startDate : leaderB.startDate;
      const end = endDate(leaderA) < endDate(leaderB) ? endDate(leaderA) : endDate(leaderB);
      if (start > end) continue;
      pairs.push({
        id: `${leaderA.id}__${leaderB.id}`,
        start,
        end: end === '9999-12-31' ? null : end,
        leaderA,
        leaderB,
        relation: getRelation(leaderA.birthSign, leaderB.birthSign),
        termReadingA: getRelation(leaderA.birthSign, leaderA.termSign),
        termReadingB: getRelation(leaderB.birthSign, leaderB.termSign)
      });
    }
  }
  return pairs.sort((a, b) => a.start.localeCompare(b.start));
}

export function buildComparison({ countryA, countryB, leadersA, leadersB, diplomaticEvents }) {
  const pairs = buildLeaderPairs(leadersA, leadersB);
  const key = pairKey(countryA.id, countryB.id);
  const events = diplomaticEvents
    .filter((event) => pairKey(event.countryA, event.countryB) === key)
    .map((event) => {
      const pair = pairs.find((item) => item.start <= event.date && (!item.end || event.date <= item.end));
      return {
        ...event,
        pairId: pair?.id ?? null,
        relation: pair?.relation ?? null,
        leaderA: pair?.leaderA?.name ?? null,
        leaderB: pair?.leaderB?.name ?? null
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    countryA,
    countryB,
    pairKey: key,
    pairs,
    events,
    relationCounts: pairs.reduce((counts, pair) => {
      counts[pair.relation] = (counts[pair.relation] ?? 0) + 1;
      return counts;
    }, {})
  };
}
