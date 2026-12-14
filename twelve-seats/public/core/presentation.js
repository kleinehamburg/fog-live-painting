import { getRelation } from './zodiac.js';

const AXES = [
  { id: 'prosperity', label: 'PROSPERITY' },
  { id: 'stability', label: 'STABILITY' },
  { id: 'openness', label: 'OPENNESS' },
  { id: 'influence', label: 'INFLUENCE' }
];

export function formatTerm(term) {
  const start = term.startDate.slice(0, 4);
  const end = term.endDate ? term.endDate.slice(0, 4) : 'PRESENT';
  return `${start}-${end}`;
}

export function buildPrologueViewModel({ leaders, events, prologue, zodiac }) {
  const leader = leaders.find((item) => item.id === prologue.termId);
  if (!leader) throw new Error('PROLOGUE_TERM_NOT_FOUND');
  return {
    countryName: 'United States',
    termLabel: formatTerm(leader),
    leaderName: leader.name,
    birthSign: leader.birthSign,
    alternateBirthSign: leader.alternateBirthSign,
    birthSignConfidence: leader.birthSignConfidence,
    termSign: leader.termSign,
    relation: getRelation(leader.birthSign, leader.termSign),
    alternateRelation: leader.alternateBirthSign ? getRelation(leader.alternateBirthSign, leader.termSign) : null,
    evidence: prologue.evidence,
    recordSummary: prologue.recordSummary,
    zodiacReading: prologue.zodiacReading,
    counterReading: prologue.counterReading,
    signs: zodiac.signs,
    termEvents: events.filter((event) => event.termId === leader.id)
  };
}

export function buildDossierModel({ country, leaders, events, selectedTermId, showGhost = false }) {
  const allTerms = leaders.map((term) => ({
    ...term,
    layer: term.layer ?? 'main',
    label: formatTerm(term),
    relation: getRelation(term.birthSign, term.termSign),
    alternateRelation: term.alternateBirthSign ? getRelation(term.alternateBirthSign, term.termSign) : null,
    hasEvidence: events.some((event) => event.termId === term.id && event.phase === 'term')
  }));
  const terms = showGhost ? allTerms : allTerms.filter((term) => term.layer !== 'ghost');
  const selectedTerm = terms.find((term) => term.id === selectedTermId) ?? terms.at(-1);
  if (!selectedTerm) throw new Error('DOSSIER_TERM_NOT_FOUND');
  const selectedEvents = events.filter((event) => event.termId === selectedTerm.id && event.phase === 'term');
  const mainTerms = allTerms.filter((term) => term.layer !== 'ghost');
  const ghostTerms = allTerms.filter((term) => term.layer === 'ghost');
  return {
    country,
    terms,
    selectedTerm,
    hasGhost: ghostTerms.length > 0,
    showGhost,
    coverage: {
      mainTotal: mainTerms.length,
      mainCurated: mainTerms.filter((term) => term.hasEvidence).length,
      ghostTotal: ghostTerms.length,
      ghostCurated: ghostTerms.filter((term) => term.hasEvidence).length
    },
    axes: AXES.map((axis) => ({ ...axis, events: selectedEvents.filter((event) => event.axis === axis.id) })),
    evidenceStatus: selectedEvents.length > 0 ? 'complete' : 'pending',
    relation: getRelation(selectedTerm.birthSign, selectedTerm.termSign),
    alternateRelation: selectedTerm.alternateBirthSign ? getRelation(selectedTerm.alternateBirthSign, selectedTerm.termSign) : null,
    sources: selectedTerm.sourceIds
  };
}
