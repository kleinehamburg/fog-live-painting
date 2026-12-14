import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateCountries, validateSources, validateZodiac } from '../public/core/validation.js';
const countries = JSON.parse(await readFile(new URL('../public/data/countries.json', import.meta.url)));
const zodiac = JSON.parse(await readFile(new URL('../public/data/zodiac.json', import.meta.url)));
const sources = JSON.parse(await readFile(new URL('../public/data/sources.json', import.meta.url)));
test('data files satisfy their contracts', () => {
  assert.equal(validateCountries(countries), true);
  assert.equal(validateZodiac(zodiac), true);
  assert.equal(validateSources(sources), true);
});

test('country availability accepts only the supported unavailable state', () => {
  const invalid = countries.map((country) => country.id === 'chn' ? { ...country, availability: 'hidden' } : country);
  assert.equal(validateCountries(invalid), false);
});
