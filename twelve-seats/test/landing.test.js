import test from 'node:test';
import assert from 'node:assert/strict';
import { ZODIAC_SEALS, renderZodiacSealPattern } from '../public/ui/zodiac-seals.js';

test('the landing zodiac pattern contains all twelve small-seal characters', () => {
  const markup = renderZodiacSealPattern();
  assert.equal(ZODIAC_SEALS.length, 12);
  assert.deepEqual(ZODIAC_SEALS.map((seal) => seal.id), [
    'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake',
    'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'
  ]);
  assert.deepEqual(ZODIAC_SEALS.map((seal) => seal.glyph), [
    '\u9F20', '\u725B', '\u864E', '\u5154', '\u9F8D', '\u86C7',
    '\u99AC', '\u7F8A', '\u7334', '\u9DC4', '\u72D7', '\u8C6C'
  ]);
  assert.equal((markup.match(/data-seal=/g) ?? []).length, 12);
  for (const seal of ZODIAC_SEALS) {
    assert.match(markup, new RegExp(`data-seal="${seal.id}"`));
  }
  assert.match(markup, /zodiac-seal-glyph/);
  assert.match(markup, /zodiac-orbit-rotor/);
  assert.match(markup, /aria-hidden="true"/);
});
