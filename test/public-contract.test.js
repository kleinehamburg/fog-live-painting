import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('page contains the 16:9 painting shell and accessible HUD', async () => {
  const [html, css] = await Promise.all([
    readFile('public/index.html', 'utf8'),
    readFile('public/styles.css', 'utf8')
  ]);
  assert.match(html, /id="fog"/);
  assert.match(html, /id="hud"/);
  assert.match(html, /A LIVE PAINTING OF THE AIR/);
  assert.match(css, /aspect-ratio:\s*16\s*\/\s*9/);
});

test('renderer wires live data and interaction uniforms', async () => {
  const [renderer, main, fragment] = await Promise.all([
    readFile('public/fog-renderer.js', 'utf8'),
    readFile('public/main.js', 'utf8'),
    readFile('public/shaders/fog.frag.js', 'utf8')
  ]);
  assert.match(renderer, /u_stationCount/);
  assert.match(renderer, /u_pollution/);
  assert.match(main, /data\/fog\.json/);
  assert.match(main, /requestFullscreen/);
  assert.match(main, /pointerdown/);
  assert.match(fragment, /for \(int i = 0; i < 64; i\+\+\)/);
});
