import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, transition, attachAudit } from '../public/state.js';

test('initial state starts at the landing screen', () => {
  assert.deepEqual(createInitialState(), {
    phase: 'LANDING', selectedCountryId: null, selectedTermId: null, guess: null,
    confidence: null, systemResult: null, compareCountryId: null, lastAudit: null, forecastYear: null, showGhost: false, compareCountryA: 'usa', compareCountryB: 'gbr'
  });
});
test('the blind-test path reaches reveal and dossier', () => {
  let state = createInitialState();
  state = transition(state, { type: 'START_BLIND_TEST', payload: { countryId: 'usa', termId: 'us-nixon-1969' } });
  assert.equal(state.phase, 'BLIND_TEST');
  state = transition(state, { type: 'SUBMIT_GUESS', payload: { guess: 'rat', confidence: 'medium' } });
  assert.equal(state.phase, 'REVEAL');
  assert.equal(state.guess, 'rat');
  state = transition(state, { type: 'OPEN_DOSSIER' });
  assert.equal(state.phase, 'DOSSIER');
});
test('clicking an active country opens the dossier', () => {
  const state = transition(createInitialState(), { type: 'OPEN_COUNTRY', payload: { countryId: 'usa', termId: 'us-nixon-1969' } });
  assert.equal(state.phase, 'DOSSIER');
  assert.equal(state.selectedTermId, 'us-nixon-1969');
});
test('the map can be opened directly from landing', () => {
  let state = transition(createInitialState(), { type: 'OPEN_MAP' });
  assert.equal(state.phase, 'EXPLORE');
  state = transition(state, { type: 'OPEN_COUNTRY', payload: { countryId: 'gbr', termId: 'uk-attlee-1945' } });
  assert.equal(state.phase, 'DOSSIER');
  assert.equal(state.selectedCountryId, 'gbr');
});

test('the comparison mode can select two countries', () => {
  let state = transition(createInitialState(), { type: 'OPEN_MAP' });
  state = transition(state, { type: 'OPEN_COMPARE' });
  assert.equal(state.phase, 'COMPARE');
  state = transition(state, { type: 'SET_COMPARE_COUNTRY', payload: { slot: 'a', countryId: 'chn' } });
  assert.equal(state.compareCountryA, 'chn');
});

test('invalid events do not mutate state', () => {
  const state = createInitialState();
  assert.equal(transition(state, { type: 'OPEN_AUDIT' }), state);
});
test('attachAudit stores the blind top three', () => {
  const state = createInitialState();
  const next = attachAudit(state, { blind: { top3: [{ sign: 'rat', probability: 1 }] } });
  assert.equal(next.systemResult[0].sign, 'rat');
});
