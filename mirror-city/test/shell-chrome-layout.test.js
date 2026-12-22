import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('../../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

const innerPages = [
  'miniature-world/public/index.html',
  'mirror-city/editions/edition-02/public/index.html',
  'mirror-city/editions/edition-02-lantern-symphony/public/lantern/index.html',
  'mirror-city/editions/edition-02-lantern-symphony/public/score/index.html',
  'mirror-city/editions/edition-03-cut-composition/public/paper/index.html',
  'mirror-city/editions/edition-03-cut-composition/public/composition/index.html',
  'mirror-city/editions/edition-04-stitch-impression/public/stitch/index.html',
  'mirror-city/editions/edition-04-stitch-impression/public/impression/index.html',
  'mirror-city/editions/edition-05-shadow-pop/public/shadow/index.html',
  'mirror-city/editions/edition-05-shadow-pop/public/pop/index.html',
  'mirror-city/editions/edition-06-cursive-carving/public/cursive/index.html',
  'mirror-city/editions/edition-06-cursive-carving/public/carving/index.html',
  'mirror-city/editions/edition-07-porcelain-polka/public/porcelain/index.html',
  'mirror-city/editions/edition-07-porcelain-polka/public/polka/index.html',
  'mirror-city/editions/edition-08-mask-aria/public/mask/index.html',
  'mirror-city/editions/edition-08-mask-aria/public/opera/index.html',
  'mirror-city/editions/edition-09-dougong-gaudi/public/dougong/index.html',
  'mirror-city/editions/edition-09-dougong-gaudi/public/gaudi/index.html',
  'mirror-city/editions/edition-10-strings-sun/public/guzheng/index.html',
  'mirror-city/editions/edition-10-strings-sun/public/egypt/index.html'
];

test('player shell keeps perspective controls above art and editorial controls below it', async () => {
  const css = await read('mirror-city/shared/shell-chrome.css');
  const js = await read('mirror-city/shared/shell-chrome.js');
  assert.match(css, /\.dual-stage\.shell-chrome\s*\{[^}]*display:\s*flex !important/);
  assert.match(css, /\.shell-topbar\s*\{[^}]*display:\s*grid/);
  assert.match(css, /\.shell-art-slot\s*\{[^}]*flex:\s*1 1 auto/);
  assert.match(css, /\.shell-editorial\s*\{[^}]*display:\s*flex/);
  assert.match(css, /\.shell-chrome \.perspective-switch\s*\{[^}]*position:\s*static !important/);
  assert.match(js, /shell-topbar/);
  assert.match(js, /shell-art-slot/);
  assert.match(js, /shell-editorial/);
  assert.match(js, /availableHeight \* 16 \/ 9/);
  assert.match(js, /doc\.documentElement\.classList\.add\('lens-canvas-only'\)/);
  assert.match(js, /querySelector\('#dissolve, #dissolve-button'\)/);
  assert.match(js, /querySelector\('#story, #story-strip'\)/);
  assert.match(js, /querySelector\('#pause, #pause-button'\)/);
  assert.match(js, /querySelector\('#sound'\)/);
});

test('clean canvas stylesheet removes all persistent overlays without hiding evidence panels', async () => {
  const css = await read('mirror-city/shared/canvas-clean.css');
  assert.match(css, /html\.lens-canvas-only \.stage\s*\{[^}]*display:\s*block !important/);
  assert.match(css, /html\.lens-canvas-only \.frame,[\s\S]*?width:\s*100% !important/);
  assert.match(css, /html\.lens-canvas-only canvas,[\s\S]*?width:\s*100% !important/);
  assert.match(css, /html\.lens-canvas-only header/);
  assert.match(css, /html\.lens-canvas-only \.story/);
  assert.match(css, /html\.lens-canvas-only \.dissolve/);
  assert.match(css, /html\.lens-canvas-only #main-ui/);
  assert.match(css, /html\.lens-canvas-only #story-strip/);
  assert.match(css, /html\.lens-canvas-only #dissolve-button/);
  assert.doesNotMatch(css, /html\.lens-canvas-only\s+(?:aside|#details|#details-panel)/);
});

test('both shared roots expose identical player assets for Edition 01 and Editions 02–10', async () => {
  for (const name of ['canvas-clean.css', 'shell-chrome.css', 'shell-chrome.js']) {
    const a = await read(`mirror-city/shared/${name}`);
    const b = await read(`miniature-world/shared/${name}`);
    assert.equal(a, b, `${name} should be identical in both shared roots`);
  }
});

test('all ten edition shells load the shared chrome and all twenty perspective pages load clean-canvas CSS', async () => {
  const editionDirs = (await readdir(new URL('mirror-city/editions/', root))).filter((name) => /^edition-(?:0[2-9]|10)-/.test(name));
  assert.equal(editionDirs.length, 9);
  const shells = ['mirror-city/dual/public/index.html', ...editionDirs.map((name) => `mirror-city/editions/${name}/public/shell/index.html`)];
  assert.equal(shells.length, 10);
  for (const path of shells) {
    const html = await read(path);
    assert.match(html, /\/shared\/shell-chrome\.css/, path);
    assert.match(html, /\/shared\/shell-chrome\.js/, path);
  }
  assert.equal(innerPages.length, 20);
  for (const path of innerPages) assert.match(await read(path), /\/shared\/canvas-clean\.css/, path);
});

test('suite screen yields height to the edition player instead of enforcing an outer 16:9 overlay', async () => {
  const css = await read('mirror-city/suite/public/styles.css');
  const screenRule = css.match(/\.screen\s*\{([^}]*)\}/)?.[1] || '';
  assert.match(screenRule, /flex:\s*1 1 auto/);
  assert.doesNotMatch(screenRule, /aspect-ratio/);
  assert.match(css, /#edition-frame\s*\{[^}]*width:\s*100%[^}]*height:\s*100%/);
});
