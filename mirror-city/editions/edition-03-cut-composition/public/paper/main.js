import { hashString } from '../../../../shared/deterministic.js';
import { planPaperCutScene } from './planner.js';
import { drawPaperCutScene } from './renderer.js';
import { drawCutDissolve, planCutDissolve, sampleCutDissolve } from './cut-dissolve.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

let snapshot = null;
let scene = null;
let userPaused = false;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let cutPlan = null;
let cutSource = null;
let cutStarted = 0;

const paused = () => userPaused || !perspectiveActive;
const setStatus = (status) => { $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO'; };

function apply(next) {
  snapshot = next;
  scene = planPaperCutScene(next);
  introStarted = performance.now();
  replay = 0;
  dissolving = false;
  cutPlan = null;
  cutSource = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  setStatus(next.status);
  $('sourceName').textContent = `SOURCE · ${String(next.source.name).toUpperCase()}`;
  $('theme').textContent = next.theme.label;
  $('headline').textContent = next.article.title;
  $('detailTitle').textContent = next.article.title;
  $('summary').textContent = next.article.summary;
  $('detailSource').textContent = `Source · ${next.source.name}`;
  $('date').textContent = next.day;
  $('themeDetail').textContent = next.theme.label;
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Cut density, symmetry and motifs are derived from this report.`;
  const link = $('articleLink');
  if (/^https?:\/\//.test(next.article.url)) { link.href = next.article.url; link.style.display = 'inline-block'; } else link.style.display = 'none';
}

async function api(path, options) { return (await fetch(path, options)).json(); }

function finishCut() {
  replay += 1;
  scene = planPaperCutScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  dissolving = false;
  cutPlan = null;
  cutSource = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'The paper image has fallen away. A new pattern is cut from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function regenerate() {
  if (dissolving || !snapshot || !scene) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'CUTTING & DROPPING…';
  cutSource = document.createElement('canvas');
  cutSource.width = 1920;
  cutSource.height = 1080;
  cutSource.getContext('2d').drawImage(canvas, 0, 0);
  cutPlan = planCutDissolve(scene);
  cutStarted = performance.now();
}

function render(now) {
  const delta = paused() || dissolving ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  time += delta;
  if (scene) {
    if (dissolving && cutPlan && cutSource) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = reducedMotion ? 1000 : 4400;
      const progress = Math.min(1, (now - cutStarted) / duration);
      drawCutDissolve(ctx, cutSource, cutPlan, sampleCutDissolve(cutPlan, progress, { reducedMotion }));
      if (progress >= 1) finishCut();
    } else {
      drawPaperCutScene(ctx, scene, { time, intro: Math.min(1, (now - introStarted) / 1800) });
    }
  }
  requestAnimationFrame(render);
}

$('story').onclick = () => { $('details').classList.add('open'); $('details').setAttribute('aria-hidden', 'false'); };
$('close').onclick = () => { $('details').classList.remove('open'); $('details').setAttribute('aria-hidden', 'true'); };
$('pause').onclick = () => { userPaused = !userPaused; $('pause').textContent = userPaused ? 'Resume' : 'Pause'; };
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); $('pause').click(); }
  if (event.key.toLowerCase() === 'd') regenerate();
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  perspectiveActive = event.data.value === 'cn-ru' && event.data.active === true;
});

apply(await api('./api/world'));
requestAnimationFrame(render);
