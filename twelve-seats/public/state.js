const TRANSITIONS = {
  LANDING: { START_BLIND_TEST: 'BLIND_TEST', OPEN_COUNTRY: 'DOSSIER', OPEN_MAP: 'EXPLORE' },
  EXPLORE: { OPEN_COUNTRY: 'DOSSIER', START_BLIND_TEST: 'BLIND_TEST', OPEN_COMPARE: 'COMPARE' },
  BLIND_TEST: { SUBMIT_GUESS: 'REVEAL' },
  REVEAL: { OPEN_DOSSIER: 'DOSSIER' },
  DOSSIER: { OPEN_AUDIT: 'AUDIT', START_BLIND_TEST: 'BLIND_TEST', OPEN_FORECAST: 'FORECAST', OPEN_COUNTRY: 'DOSSIER', OPEN_MAP: 'EXPLORE' },
  AUDIT: { START_BLIND_TEST: 'BLIND_TEST', OPEN_DOSSIER: 'DOSSIER', OPEN_COUNTRY: 'DOSSIER', OPEN_MAP: 'EXPLORE' },
  FORECAST: { OPEN_DOSSIER: 'DOSSIER', OPEN_AUDIT: 'AUDIT', OPEN_COUNTRY: 'DOSSIER', OPEN_MAP: 'EXPLORE' },
  COMPARE: { OPEN_MAP: 'EXPLORE', OPEN_DOSSIER: 'DOSSIER', OPEN_COUNTRY: 'DOSSIER', SET_COMPARE_COUNTRY: 'COMPARE' }
};

export function createInitialState() {
  return {
    phase: 'LANDING',
    selectedCountryId: null,
    selectedTermId: null,
    guess: null,
    confidence: null,
    systemResult: null,
    compareCountryId: null,
    lastAudit: null,
    forecastYear: null,
    showGhost: false,
    compareCountryA: 'usa',
    compareCountryB: 'gbr'
  };
}

export function transition(state, event) {
  const nextPhase = TRANSITIONS[state.phase]?.[event.type];
  if (!nextPhase) return state;
  const payload = event.payload ?? {};
  const next = { ...state, phase: nextPhase };
  if (event.type === 'START_BLIND_TEST') {
    next.selectedCountryId = payload.countryId ?? state.selectedCountryId;
    next.selectedTermId = payload.termId ?? state.selectedTermId;
    next.guess = null;
    next.confidence = null;
    next.systemResult = null;
    next.lastAudit = null;
    next.showGhost = false;
  }
  if (event.type === 'OPEN_COUNTRY') {
    next.selectedCountryId = payload.countryId;
    next.selectedTermId = payload.termId;
    next.showGhost = false;
  }
  if (event.type === 'SET_COMPARE_COUNTRY') {
    if (payload.slot === 'a') next.compareCountryA = payload.countryId;
    if (payload.slot === 'b') next.compareCountryB = payload.countryId;
  }

  if (event.type === 'SUBMIT_GUESS') {
    next.guess = payload.guess;
    next.confidence = payload.confidence;
  }
  return next;
}

export function attachAudit(state, audit) {
  return { ...state, systemResult: audit.blind.top3, lastAudit: audit };
}
