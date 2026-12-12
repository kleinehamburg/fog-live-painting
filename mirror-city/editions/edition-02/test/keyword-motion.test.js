import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionProfile, motionAt, motionKeywords } from '../public/keyword-motion.js';

const snapshot = { article: { title: 'China announces electric vehicle policy' }, theme: { label: 'Technology & Industry' }, reasoning: { matchedTerms: ['China', 'electric vehicle'] } };

test('keywords map deterministically to independent motion profiles', () => {
  const keywords = motionKeywords(snapshot);
  const a = createMotionProfile(keywords, 42);
  const b = createMotionProfile(keywords, 42);
  assert.deepEqual(a, b);
  assert.ok(a.some((profile) => profile.keyword === 'electric vehicle'));
  assert.notEqual(a[0].pointSpeed, a[1].pointSpeed);
});

test('reduced motion freezes point line and plane movement', () => {
  const profile = createMotionProfile(['China'], 1);
  assert.deepEqual({ point: motionAt(profile, 0, 12, true).point, line: motionAt(profile, 0, 12, true).line, plane: motionAt(profile, 0, 12, true).plane }, { point: 0, line: 0, plane: 0 });
});
