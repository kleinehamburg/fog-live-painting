import { hashString } from '../../../../shared/deterministic.js';
import { planPaperCutScene } from './planner.js';
import { drawPaperCutScene } from './renderer.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
let snapshot = null, scene = null, paused = false, time = 0, last = performance.now(), introStarted = performance.now(), fade = 0, dissolving = false, replay = 0;

const setStatus = (status) => { $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO'; };

function apply(next) {
  snapshot = next;
  scene = planPaperCutScene(next);
  introStarted = performance.now();
  replay = 0;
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

async function regenerate() {
  if (dissolving || !snapshot) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'CUTTING…';
  const started = performance.now();
  await new Promise((resolve) => { const step = (now) => { fade = Math.min(1, (now - started) / 900); if (fade < 1) requestAnimationFrame(step); else resolve(); }; requestAnimationFrame(step); });
  replay += 1;
  scene = planPaperCutScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  fade = 0; dissolving = false;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'A new paper-cut pattern has been cut from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2400);
}

function render(now) {
  const delta = paused ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now; time += delta;
  if (scene) {
    drawPaperCutScene(ctx, scene, { time, intro: Math.min(1, (now - introStarted) / 1800) });
    if (fade > 0) { ctx.save(); ctx.globalAlpha = fade * 0.94; ctx.fillStyle = '#f3dfb8'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); }
  }
  requestAnimationFrame(render);
}

$('story').onclick = () => { $('details').classList.add('open'); $('details').setAttribute('aria-hidden', 'false'); };
$('close').onclick = () => { $('details').classList.remove('open'); $('details').setAttribute('aria-hidden', 'true'); };
$('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? 'Resume' : 'Pause'; };
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => { if (event.code === 'Space') { event.preventDefault(); $('pause').click(); } if (event.key.toLowerCase() === 'd') regenerate(); });
window.addEventListener('message', (event) => { if (event.origin === location.origin && event.data?.type === 'perspective') paused = event.data.active !== true; });
apply(await api('./api/world'));
requestAnimationFrame(render);
