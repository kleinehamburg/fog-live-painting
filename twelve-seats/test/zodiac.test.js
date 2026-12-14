import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBirthSign, calculateTermSign, getRelation, signFromYear } from '../public/core/zodiac.js';
test('signFromYear follows the standard cycle', () => {
  assert.equal(signFromYear(2020), 'rat');
  assert.equal(signFromYear(1969), 'rooster');
  assert.equal(signFromYear(1911), 'pig');
});
test('Nixon is a boundary case between Rat and Ox', () => {
  assert.deepEqual(calculateBirthSign('1913-01-09'), { primary: 'rat', alternate: 'ox', confidence: 'boundary', convention: 'lunar-new-year' });
});
test('Reagan is a high-confidence Pig', () => {
  assert.deepEqual(calculateBirthSign('1911-02-06'), { primary: 'pig', alternate: null, confidence: 'high', convention: 'lunar-new-year' });
});
test('term signs use the Gregorian year', () => {
  assert.deepEqual(calculateTermSign('1969-01-20'), { sign: 'rooster', convention: 'gregorian-year' });
  assert.deepEqual(calculateTermSign('2021-01-20'), { sign: 'ox', convention: 'gregorian-year' });
});
test('relationships resolve all states', () => {
  assert.equal(getRelation('ox', 'rooster'), 'harmony');
  assert.equal(getRelation('dog', 'rooster'), 'clash');
  assert.equal(getRelation('rat', 'rooster'), 'neutral');
  assert.equal(getRelation('rat', 'rat'), 'mixed');
});
