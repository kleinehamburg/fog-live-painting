import test from 'node:test';
import assert from 'node:assert/strict';
import { planOrchestralExit } from '../public/score/orchestral-dissolve.js';

const score = {
  families: {
    strings: { gain: 0.7 }, woodwinds: { gain: 0.6 },
    brass: { gain: 0.8 }, percussion: { gain: 0.5 }
  },
  events: [{ bar: 1, beat: 1, type: 'entry', family: 'strings', intensity: 0.6 }]
};

test('all orchestral families receive ordered exit cues', () => {
  const plan = planOrchestralExit(score);
  assert.deepEqual(plan.cues.map((cue) => cue.family), ['strings', 'woodwinds', 'brass', 'percussion']);
  assert.ok(plan.cues.every((cue, index) => index === 0 || cue.start > plan.cues[index - 1].start));
  assert.equal(plan.tutti.family, 'tutti');
  assert.equal(plan.duration, 4800);
});
