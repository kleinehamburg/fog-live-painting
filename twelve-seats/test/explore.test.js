import test from 'node:test';
import assert from 'node:assert/strict';
import { countryPillMarkup } from '../public/ui/explore.js';

test('Explore lists China as a visible but disabled country button', () => {
  const markup = countryPillMarkup({
    id: 'chn',
    name: 'China',
    status: 'pending',
    availability: 'unavailable'
  });
  assert.match(markup, /data-country-id="chn"/);
  assert.match(markup, />CHINA<\/button>/);
  assert.match(markup, /\bdisabled\b/);
  assert.match(markup, /aria-disabled="true"/);
  assert.match(markup, /aria-label="China: ARCHIVE UNAVAILABLE"/);
  assert.match(markup, /title="ARCHIVE UNAVAILABLE"/);
});

test('Explore keeps active countries clickable', () => {
  const markup = countryPillMarkup({ id: 'usa', name: 'United States', status: 'active' });
  assert.match(markup, /data-country-id="usa"/);
  assert.doesNotMatch(markup, /\bdisabled\b/);
  assert.doesNotMatch(markup, /aria-disabled/);
});
