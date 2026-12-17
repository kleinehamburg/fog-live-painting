import { hashString } from '../../../../shared/deterministic.js';
import { planGuzhengScene } from './planner.js';
import { drawGuzhengScene } from './renderer.js';
import { drawMistCall, sampleMist, SWAP_PROGRESS } from './mist.js';
import { createGuzhengEngine } from './audio.js';

const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = (id) => document.getElementById(id);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const FRAME_INTERVAL = 1000 / 30;
const DISSOLVE_DURATION = 4200;
const DISSOLVE_REDUCED_DURATION = 1800;
const audio = createGuzhengEngine();

let snapshot = null;
let scene = null;
let userPaused = false;
let perspectiveActive = true;
let time = 0;
let last = performance.now();
let lastDraw = 0;
let introStarted = performance.now();
let replay = 0;
let dissolving = false;
let dissolveStarted = 0;
let dissolveSeed = 0;
let swapped = false;

const paused = () => userPaused || !perspectiveActive || document.hidden;
const setStatus = (status) => {
  $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO';
};

function updateSoundButton(on) {
  $('sound').textContent = on ? 'Sound: On' : 'Sound: Off';
  $('sound').setAttribute('aria-pressed', String(on));
}

function updateDetails() {
  if (!scene) return;
  $('items').innerHTML = [
    `SCENE ${scene.scene.replaceAll('-', ' ')}`,
    `MOUNTAINS ${scene.mountainCount}`,
    `WATERFALLS ${scene.waterfallCount}`,
    `RIPPLES ${scene.ripples.length}`
  ].map((item) => `<span>${item}</span>`).join('');
}

function apply(next) {
  snapshot = next;
  scene = planGuzhengScene(next);
  introStarted = performance.now();
  last = performance.now();
  lastDraw = 0;
  replay = 0;
  dissolving = false;
  swapped = false;
  audio.updateScene(scene.guzhengSeed, scene.guzhengTempo);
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
  updateSoundButton(audio.isEnabled());
  $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Egyptian pyramids, Nile boats, palms, temples and river ledges are translated into Chinese ink mountains, waterfalls and an original guzheng phrase.`;
  updateDetails();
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

function swapSceneDuringMist() {
  replay += 1;
  scene = planGuzhengScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) });
  introStarted = performance.now();
  swapped = true;
  updateDetails();
}

function finishMist() {
  dissolving = false;
  swapped = false;
  last = performance.now();
  lastDraw = 0;
  introStarted = performance.now();
  $('dissolve').disabled = false;
  $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET';
  $('toast').textContent = 'Mist gathered over the mountains, completely veiled the scene, and parted to reveal a new landscape. A new guzheng phrase begins.';
  $('toast').classList.add('show');
  setTimeout(() => $('toast').classList.remove('show'), 3000);
  audio.finishDissolveCall(scene.guzhengSeed, scene.guzhengTempo);
}

function regenerate() {
  if (dissolving || !scene) return;
  dissolving = true;
  swapped = false;
  dissolveStarted = performance.now();
  dissolveSeed = scene.seed;
  lastDraw = 0;
  $('dissolve').disabled = true;
  $('dissolve').firstElementChild.textContent = 'GATHERING THE MIST…';
  const durationMs = reducedMotionQuery.matches ? DISSOLVE_REDUCED_DURATION : DISSOLVE_DURATION;
  audio.startDissolveCall({ durationMs });
}

function render(now) {
  if (!scene) {
    requestAnimationFrame(render);
    return;
  }
  if (!dissolving && paused()) {
    last = now;
    requestAnimationFrame(render);
    return;
  }
  if (now - lastDraw < FRAME_INTERVAL) {
    requestAnimationFrame(render);
    return;
  }

  const delta = dissolving ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  lastDraw = now;
  time += delta;
  const reducedMotion = reducedMotionQuery.matches;
  const energy = audio.isEnabled() ? audio.getLevel() : 0;

  if (dissolving) {
    const duration = reducedMotion ? DISSOLVE_REDUCED_DURATION : DISSOLVE_DURATION;
    const progress = Math.min(1, (now - dissolveStarted) / duration);
    if (!swapped && progress >= SWAP_PROGRESS) swapSceneDuringMist();
    const sample = sampleMist(dissolveSeed, progress, { reducedMotion });
    drawMistCall(ctx, scene, sample, { time, energy });
    if (progress >= 1) finishMist();
  } else {
    drawGuzhengScene(ctx, scene, {
      time,
      intro: Math.min(1, (now - introStarted) / 1700),
      reducedMotion,
      energy
    });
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
  userPaused = !userPaused;
  $('pause').textContent = userPaused ? 'Resume' : 'Pause';
  last = performance.now();
  lastDraw = 0;
};
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('sound').onclick = async () => {
  try {
    const on = await audio.toggle();
    updateSoundButton(on);
  } catch {
    $('toast').textContent = 'Audio is unavailable in this browser.';
    $('toast').classList.add('show');
    setTimeout(() => $('toast').classList.remove('show'), 2400);
  }
};
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    $('pause').click();
  }
  if (event.key.toLowerCase() === 'd') regenerate();
  if (event.key.toLowerCase() === 's') $('sound').click();
  if ((event.key === '1' || event.key === '2') && window.parent !== window) {
    window.parent.postMessage({ type: 'shell-key', key: event.key }, location.origin);
  }
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'perspective') return;
  const active = event.data.value === 'cn-eg' && event.data.active === true;
  if (active !== perspectiveActive) {
    perspectiveActive = active;
    last = performance.now();
    lastDraw = 0;
    audio.setViewActive(active && !document.hidden);
  }
});
document.addEventListener('visibilitychange', () => {
  audio.setViewActive(perspectiveActive && !document.hidden);
});

apply(await api('./api/world'));
requestAnimationFrame(render);
