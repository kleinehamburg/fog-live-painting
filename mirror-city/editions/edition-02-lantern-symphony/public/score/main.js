import { hashString } from '../../../../shared/deterministic.js';
import { buildSymphonicScore } from './score-engine.js';
import { drawScoreCity } from './renderer.js';
import { createSymphonyAudio } from './audio-engine.js';
import { drawOrchestralExit, planOrchestralExit } from './orchestral-dissolve.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);
const audio = createSymphonyAudio();

let snapshot = null;
let score = null;
let paused = false;
let soundEnabled = false;
let soundAvailable = true;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let exitSource = null;
let exitPlan = null;
let exitStarted = 0;

function setStatus(status) {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
}

function updateSoundUi() {
  if (!soundAvailable) {
    $('sound').textContent = 'AUDIO UNAVAILABLE';
    $('sound').setAttribute('aria-pressed', 'false');
    $('sound').disabled = true;
    return;
  }
  $('sound').textContent = soundEnabled ? 'SOUND OFF' : 'SOUND ON';
  $('sound').setAttribute('aria-pressed', String(soundEnabled));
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
  if (soundEnabled && perspectiveActive && !paused) audio.playScore(score);
}

async function api(path, options) {
  return (await fetch(path, options)).json();
}

async function toggleSound() {
  if (!soundAvailable) return;
  if (!soundEnabled) {
    const result = await audio.enable();
    if (!result.ok) {
      soundAvailable = false;
      updateSoundUi();
      $('toast').textContent = 'Web Audio is unavailable in this browser. The visual score remains active.';
      $('toast').classList.add('show');
      setTimeout(() => $('toast').classList.remove('show'), 2800);
      return;
    }
    soundEnabled = true;
    audio.playScore(score);
    $('toast').textContent = 'Original symphonic motif enabled.';
    $('toast').classList.add('show');
    setTimeout(() => $('toast').classList.remove('show'), 1800);
  } else {
    await audio.disable();
    soundEnabled = false;
  }
  updateSoundUi();
}

function finishExit() {
  replay += 1;
  score = buildSymphonicScore({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  dissolving = false;
  exitSource = null;
  exitPlan = null;
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'A new city has been scored from the same report.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 2400);
  if (soundEnabled && perspectiveActive && !paused) audio.playScore(score);
}

function beginExit() {
  if (dissolving || !snapshot || !score) return;
  dissolving = true;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'ORCHESTRA EXIT…';
  exitSource = document.createElement('canvas');
  exitSource.width = 1920;
  exitSource.height = 1080;
  exitSource.getContext('2d').drawImage(canvas, 0, 0);
  exitPlan = planOrchestralExit(score);
  exitStarted = performance.now();
  if (soundEnabled && perspectiveActive) audio.startExit(score);
}

function render(now) {
  const delta = paused ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  time += delta;
  const intro = Math.min(1, (now - introStarted) / 1800);
  if (score) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (dissolving && exitSource && exitPlan) {
      const duration = reducedMotion ? 900 : exitPlan.duration;
      const progress = Math.min(1, (now - exitStarted) / duration);
      drawOrchestralExit(ctx, exitSource, exitPlan, progress, reducedMotion);
      if (progress >= 1) finishExit();
    } else {
      drawScoreCity(ctx, score, { time, intro });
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
  if (paused) audio.stop();
  else if (soundEnabled && perspectiveActive) audio.playScore(score);
};
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('sound').onclick = toggleSound;
$('dissolve').onclick = beginExit;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') { event.preventDefault(); $('pause').click(); }
  if (event.key.toLowerCase() === 'd') beginExit();
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  perspectiveActive = event.data.value === 'de-cn' && event.data.active === true;
  if (!perspectiveActive) audio.stop();
  else if (soundEnabled && !paused) audio.playScore(score);
});

updateSoundUi();
apply(await api('./api/world'));
requestAnimationFrame(render);
