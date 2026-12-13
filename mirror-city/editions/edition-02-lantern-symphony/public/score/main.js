import { hashString } from '../../../../shared/deterministic.js';
import { buildSymphonicScore } from './score-engine.js';
import { drawScoreCity } from './renderer.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

let snapshot = null;
let score = null;
let paused = false;
let soundEnabled = false;
let time = 0;
let last = performance.now();
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let fade = 0;

function setStatus(status) {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
}

function apply(next) {
  snapshot = next;
  score = buildSymphonicScore(next);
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
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Instrument entries, harmonic density and architectural masses are derived from this report.`;
  $('orchestration').innerHTML = Object.entries(score.families)
    .map(([family, value]) => `<span>${family} · ${Math.round(value.gain * 100)}%</span>`)
    .join('');
  const link = $('articleLink');
  if (/^https?:\/\//.test(next.article.url)) {
    link.href = next.article.url;
    link.style.display = 'inline-block';
  } else {
    link.style.display = 'none';
  }
}

async function api(path, options) {
  return (await fetch(path, options)).json();
}

function updateSoundUi() {
  $('sound').textContent = soundEnabled ? 'SOUND OFF' : 'SOUND ON';
  $('sound').setAttribute('aria-pressed', String(soundEnabled));
}

async function regenerate() {
  if (dissolving || !snapshot) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'ORCHESTRA EXIT…';
  const started = performance.now();
  await new Promise((resolve) => {
    const step = (now) => {
      fade = Math.min(1, (now - started) / 1400);
      if (fade < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
  replay += 1;
  score = buildSymphonicScore({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  fade = 0;
  dissolving = false;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'A new city has been scored from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2400);
}

function render(now) {
  const delta = paused ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  time += delta;
  const intro = Math.min(1, (now - introStarted) / 1800);
  if (score) {
    drawScoreCity(ctx, score, { time, intro });
    if (fade > 0) {
      ctx.save();
      ctx.globalAlpha = fade * 0.94;
      ctx.fillStyle = '#e9e1cf';
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.restore();
    }
  }
  requestAnimationFrame(render);
}

$('story').onclick = () => {
  $('details').classList.add('open');
  $('details').setAttribute('aria-hidden', 'false');
};
$('close').onclick = () => {
  $('details').classList.remove('open');
  $('details').setAttribute('aria-hidden', 'true');
};
$('pause').onclick = () => {
  paused = !paused;
  $('pause').textContent = paused ? 'Resume' : 'Pause';
};
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('sound').onclick = () => {
  soundEnabled = !soundEnabled;
  updateSoundUi();
};
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); $('pause').click(); }
  if (event.key.toLowerCase() === 'd') regenerate();
});

updateSoundUi();
apply(await api('./api/world'));
requestAnimationFrame(render);
