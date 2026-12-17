import { hashString } from '../../../../shared/deterministic.js';
import { buildComposition } from './engine.js';
import { drawComposition } from './renderer.js';
import { drawEscapeDissolve, planEscapeDissolve, sampleEscapeDissolve } from './escape-dissolve.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

let snapshot = null;
let composition = null;
let userPaused = false;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let escapePlan = null;
let escapeStarted = 0;

const paused = () => userPaused || !perspectiveActive;
const setStatus = (status) => { $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO'; };

function updateForms() {
  if (!composition) return;
  $('forms').innerHTML = [`POINTS ${composition.points.length}`, `LINES ${composition.lines.length}`, `PLANES ${composition.planes.length}`, `CIRCLES ${composition.circles.length}`].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  composition = buildComposition(next);
  introStarted = performance.now();
  replay = 0;
  dissolving = false;
  escapePlan = null;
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
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Colour, geometry, density and tension are derived from this report.`;
  updateForms();
  const link = $('articleLink');
  if (/^https?:\/\//.test(next.article.url)) { link.href = next.article.url; link.style.display = 'inline-block'; } else link.style.display = 'none';
}

async function api(path, options) { return (await fetch(path, options)).json(); }

function finishEscape() {
  replay += 1;
  composition = buildComposition({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  dissolving = false;
  escapePlan = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  updateForms();
  $('toast').textContent = 'The forms have scattered. A new composition has gathered from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2500);
}

function beginEscape() {
  if (dissolving || !composition) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'POINTS & LINES FLEEING…';
  escapePlan = planEscapeDissolve(composition);
  escapeStarted = performance.now();
}

function render(now) {
  const delta = paused() || dissolving ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  time += delta;
  if (composition) {
    if (dissolving && escapePlan) {
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration = reducedMotion ? 900 : 4400;
      const progress = Math.min(1, (now - escapeStarted) / duration);
      drawEscapeDissolve(ctx, escapePlan, sampleEscapeDissolve(escapePlan, progress, { reducedMotion }));
      if (progress >= 1) finishEscape();
    } else {
      drawComposition(ctx, composition, { time, intro: Math.min(1, (now - introStarted) / 1600) });
    }
  }
  requestAnimationFrame(render);
}

$('story').onclick = () => { $('details').classList.add('open'); $('details').setAttribute('aria-hidden', 'false'); };
$('close').onclick = () => { $('details').classList.remove('open'); $('details').setAttribute('aria-hidden', 'true'); };
$('pause').onclick = () => { userPaused = !userPaused; $('pause').textContent = userPaused ? 'Resume' : 'Pause'; };
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = beginEscape;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); $('pause').click(); }
  if (event.key.toLowerCase() === 'd') beginEscape();
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  perspectiveActive = event.data.value === 'ru-cn' && event.data.active === true;
});

apply(await api('./api/world'));
requestAnimationFrame(render);
