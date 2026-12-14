import { getRelation, SIGNS } from './zodiac.js';

export const DEFAULT_WEIGHTS = Object.freeze({
  baseRate: 0.30,
  priorRelation: 0.20,
  termRelation: 0.15,
  eventSimilarity: 0.25,
  trajectory: 0.10
});

const AXES = ['prosperity', 'stability', 'openness', 'influence'];
const RELATION_VALUE = { harmony: 1, neutral: 0, mixed: 0.25, clash: -1 };
const TONE_VALUE = { positive: 1, negative: -1, mixed: 0.25 };

function eventVector(events) {
  return AXES.map((axis) => {
    const values = events.filter((event) => event.axis === axis).map((event) => TONE_VALUE[event.tone] ?? 0);
    return values.length ? values.reduce((total, value) => total + value, 0) / values.length : 0;
  });
}
function cosine(a, b) {
  const dot = a.reduce((total, value, index) => total + value * b[index], 0);
  const magA = Math.sqrt(a.reduce((total, value) => total + value * value, 0));
  const magB = Math.sqrt(b.reduce((total, value) => total + value * value, 0));
  return magA && magB ? dot / (magA * magB) : 0;
}
const relationValue = (a, b) => RELATION_VALUE[getRelation(a, b)] ?? 0;
function recentFrequency(history, sign) {
  const recent = history.slice(-3);
  return recent.length ? recent.filter((term) => term.birthSign === sign).length / recent.length : 1 / 12;
}
function buildEvidence(priorHistory, events, topSign) {
  return priorHistory.filter((term) => term.birthSign === topSign).slice(-3).map((term) => ({
    termId: term.id,
    name: term.name,
    reason: `Historical ${topSign.toUpperCase()} term ${term.startDate.slice(0, 4)}-${term.endDate ? term.endDate.slice(0, 4) : 'PRESENT'}`,
    eventCount: events.filter((event) => event.termId === term.id).length
  }));
}
function buildCounterexamples(priorHistory, topSign) {
  return priorHistory.filter((term) => term.birthSign !== topSign).slice(-3).map((term) => ({
    termId: term.id,
    name: term.name,
    reason: 'A different sign produced a comparable historical record.'
  }));
}

export function predictSign({ history, target, events, mode = 'blind', weights = DEFAULT_WEIGHTS }) {
  const priorHistory = history.filter((term) => term.startDate < target.startDate);
  const phase = mode === 'blind' ? 'pre-term' : 'term';
  const targetTermId = target.termId ?? target.id;
  const targetEvents = events.filter((event) => event.termId === targetTermId && event.phase === phase);
  const targetVector = eventVector(targetEvents);
  const prior = priorHistory.at(-1) ?? null;
  const counts = Object.fromEntries(SIGNS.map((sign) => [sign, 1]));
  priorHistory.forEach((term) => { counts[term.birthSign] += 1; });
  const total = priorHistory.length + SIGNS.length;
  const scores = {};
  for (const sign of SIGNS) {
    const baseRate = counts[sign] / total;
    const priorRelation = prior ? relationValue(prior.birthSign, sign) : 0;
    const termRelation = relationValue(sign, target.termSign);
    let eventSimilarity = 0;
    for (const historical of priorHistory) {
      const historicalEvents = events.filter((event) => event.termId === historical.id);
      const similarity = cosine(targetVector, eventVector(historicalEvents));
      if (similarity > 0 && historical.birthSign === sign) eventSimilarity += similarity;
    }
    eventSimilarity = priorHistory.length ? eventSimilarity / priorHistory.length : 0;
    scores[sign] = weights.baseRate * baseRate
      + weights.priorRelation * priorRelation
      + weights.termRelation * termRelation
      + weights.eventSimilarity * eventSimilarity
      + weights.trajectory * recentFrequency(priorHistory, sign);
  }
  const max = Math.max(...Object.values(scores));
  const exp = Object.fromEntries(SIGNS.map((sign) => [sign, Math.exp((scores[sign] - max) * 4)]));
  const sum = Object.values(exp).reduce((totalValue, value) => totalValue + value, 0);
  const distribution = Object.fromEntries(SIGNS.map((sign) => [sign, exp[sign] / sum]));
  const ranked = SIGNS.map((sign) => ({ sign, probability: distribution[sign] })).sort((a, b) => b.probability - a.probability);
  const topSign = ranked[0].sign;
  return {
    mode,
    eventPhase: phase,
    distribution,
    ranked,
    top3: ranked.slice(0, 3),
    evidence: buildEvidence(priorHistory, events, topSign),
    counterexamples: buildCounterexamples(priorHistory, topSign)
  };
}

export function buildAuditModel({ history, target, events }) {
  const blind = predictSign({ history, target, events, mode: 'blind' });
  const hindsight = predictSign({ history, target, events, mode: 'hindsight' });
  const actual = target.birthSign;
  return {
    blind,
    hindsight,
    actual,
    alternate: target.alternateBirthSign,
    termSign: target.termSign,
    boundary: target.birthSignConfidence === 'boundary',
    blindRank: blind.ranked.findIndex((item) => item.sign === actual) + 1,
    hindsightRank: hindsight.ranked.findIndex((item) => item.sign === actual) + 1,
    hitRate: evaluateHistory({ history, events }),
    weights: DEFAULT_WEIGHTS
  };
}

export function evaluateHistory({ history, events }) {
  let top1 = 0;
  let top3 = 0;
  let evaluated = 0;
  let excludedBoundary = 0;
  for (const target of history) {
    if (target.birthSignConfidence === 'boundary') {
      excludedBoundary += 1;
      continue;
    }
    const blind = predictSign({ history, target, events, mode: 'blind' });
    const rank = blind.ranked.findIndex((item) => item.sign === target.birthSign) + 1;
    if (rank === 1) top1 += 1;
    if (rank <= 3) top3 += 1;
    evaluated += 1;
  }
  return {
    top1: evaluated ? top1 / evaluated : 0,
    top3: evaluated ? top3 / evaluated : 0,
    randomTop1: 1 / 12,
    randomTop3: 3 / 12,
    evaluated,
    excludedBoundary
  };
}
