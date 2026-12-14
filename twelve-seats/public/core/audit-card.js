export function buildAuditCard({ model, guess, confidence, audit, sourceIds = [] }) {
  return {
    countryName: model.countryName,
    termLabel: model.termLabel,
    guess,
    confidence,
    blindTop3: audit.blind.top3,
    hindsightTop3: audit.hindsight.top3,
    actual: audit.actual,
    alternate: audit.alternate,
    termSign: audit.termSign,
    boundary: audit.boundary,
    blindRank: audit.blindRank,
    hindsightRank: audit.hindsightRank,
    hitRate: audit.hitRate,
    sourceIds,
    disclaimer: 'An artistic inference, not a political forecast.'
  };
}

export function saveAuditCard(card, storage = globalThis.localStorage) {
  storage.setItem('twelve-seats-audit-v1', JSON.stringify(card));
}
