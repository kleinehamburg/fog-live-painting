import { createInkCamera } from './ink-camera.js?v=7';
import { getDemo, getWorld, refreshWorld } from './client.js?v=5';
import { createInteraction } from './interaction.js?v=5';
import { planInkCity } from './ink-city-planner.js?v=8';
import { createInkRenderer } from './ink-renderer.js?v=8';
import { createOverlay } from './ui.js?v=5';
import { createDissolveState, deriveReinterpretSeed } from './dissolve.js?v=5';
import { drawFireworks } from './fireworks-renderer.js?v=5';
import { createMirrorRuntimeContract } from './runtime.js?v=5';

const canvas = document.querySelector('#world-canvas');
const frame = document.querySelector('#world-frame');
const ctx = canvas.getContext('2d', { alpha: false });
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const camera = createInkCamera({ canvas: { width: 1920, height: 1080 } });
const renderer = createInkRenderer(canvas);
const overlay = createOverlay(frame);
const runtime = createMirrorRuntimeContract();

let snapshot = null;
let scene = null;
let introStartedAt = performance.now();
let animationTime = 0;
let lastFrameAt = performance.now();
let paused = false;
let cameraFrame = camera.get();
let hoveredId = null;
let dissolveActive = false;
let dissolveState = null;
let dissolveStartedAt = 0;
let reinterpretationIndex = 0;

function applyWorld(nextSnapshot, { reveal = true } = {}) {
  snapshot = nextSnapshot;
  reinterpretationIndex = 0;
  scene = planInkCity(snapshot);
  overlay.setWorld(snapshot);
  if (reveal) {
    introStartedAt = performance.now();
    animationTime = 0;
  }
  overlay.setLoading(false);
}

function tooltipPosition(point) {
  if (!point) return { x: 0, y: 0 };
  return {
    x: (point.x / 1920) * frame.clientWidth,
    y: (point.y / 1080) * frame.clientHeight
  };
}

function beginDissolve() {
  if (!scene || !snapshot || !runtime.activateDissolve()) return;
  dissolveState = createDissolveState(scene);
  dissolveStartedAt = performance.now();
  dissolveActive = true;
  overlay.setDissolving(true, reducedMotion ? 'FADING…' : 'DISSOLVING…');
  overlay.toast(reducedMotion
    ? 'Fading into a new interpretation of the same report.'
    : 'Chinese fireworks dissolve the city; the same report will be reinterpreted.');
}

function finishDissolve(now) {
  runtime.beginReinterpretation();
  overlay.setDissolving(true, 'REINTERPRETING…');
  reinterpretationIndex += 1;
  const nextSeed = deriveReinterpretSeed(snapshot.seed, reinterpretationIndex, snapshot.theme.id);
  scene = planInkCity({ ...snapshot, seed: nextSeed });
  introStartedAt = now;
  dissolveActive = false;
  dissolveState = null;
  runtime.finishReinterpretation();
  overlay.setDissolving(false, 'DISSOLVE & REINTERPRET');
  overlay.toast('A new city has been drawn from the same report.');
}

createInteraction({
  canvas,
  camera,
  renderer,
  onOpen: (item) => overlay.openDetails(item),
  onPauseChange: (nextPaused) => {
    paused = nextPaused;
    overlay.setPaused(paused);
  },
  onHover: (item, point) => {
    hoveredId = item?.id || null;
    if (!item) {
      overlay.hideTooltip();
      return;
    }
    const position = tooltipPosition(point);
    overlay.showTooltip(item.label || item.role || 'City object', position.x, position.y);
  },
  onToggleUi: () => overlay.toggleUi(),
  onFullscreen: () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else frame.requestFullscreen?.();
  },
  onClose: () => overlay.closeDetails(),
  onDissolve: beginDissolve
});

overlay.elements.storyStrip.addEventListener('click', () => overlay.openDetails());
overlay.elements.closeButton.addEventListener('click', () => overlay.closeDetails());
overlay.elements.restoreButton.addEventListener('click', () => overlay.showUi());
overlay.elements.hideButton.addEventListener('click', () => overlay.toggleUi());
overlay.elements.dissolveButton.addEventListener('click', beginDissolve);
overlay.elements.pauseButton.addEventListener('click', () => {
  paused = camera.togglePause();
  overlay.setPaused(paused);
});
overlay.elements.fullscreenButton.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else frame.requestFullscreen?.();
});

overlay.elements.refreshButton.addEventListener('click', async () => {
  if (!runtime.activateDissolve()) return;
  runtime.finishDissolve();
  overlay.setBusy(true);
  try {
    const next = await refreshWorld();
    applyWorld(next);
    overlay.toast(next.status === 'live' ? 'The city has been regenerated from today’s reports.' : 'The most recent successful city has been retained.');
  } catch {
    overlay.toast('The local service is unavailable. The current city remains visible.');
    overlay.setStatus(snapshot?.status || 'demo');
  } finally {
    overlay.setBusy(false);
  }
});

overlay.elements.demoButton.addEventListener('click', async () => {
  if (!runtime.activateDissolve()) return;
  runtime.finishDissolve();
  overlay.setBusy(true, 'Loading demonstration city');
  try {
    applyWorld(await getDemo());
    overlay.toast('Demonstration city loaded.');
  } catch {
    overlay.toast('Could not load the demonstration city.');
    overlay.setStatus(snapshot?.status || 'demo');
  } finally {
    overlay.setBusy(false);
  }
});

async function bootstrap() {
  overlay.setLoading(true);
  try {
    const initial = await getWorld();
    applyWorld(initial);
    if (initial.status === 'demo') {
      window.setTimeout(async () => {
        try {
          const refreshed = await refreshWorld();
          if (refreshed.status === 'live') applyWorld(refreshed);
          else overlay.setWorld(refreshed);
        } catch {
          overlay.toast('No U.S.-related report is currently available. Showing the demonstration city.');
        }
      }, 900);
    }
  } catch {
    try {
      applyWorld(await getDemo());
      overlay.toast('The local news service is not ready. The demonstration city is shown instead.');
    } catch {
      overlay.elements.loading.querySelector('p').textContent = 'Mirror City service is unavailable';
      overlay.elements.loading.querySelector('small').textContent = 'Check that the local service is running on port 4318.';
      overlay.setStatus('demo', 'OFFLINE');
    }
  }
}

function frameLoop(now) {
  const delta = paused || dissolveActive ? 0 : Math.min(0.05, (now - lastFrameAt) / 1000);
  lastFrameAt = now;
  if (!paused && !dissolveActive) {
    animationTime += delta;
    cameraFrame = camera.tick(delta, animationTime);
  }

  if (scene) {
    const introProgress = reducedMotion ? 1 : Math.min(1, Math.max(0, (now - introStartedAt) / 3000));
    renderer.draw(scene, { time: animationTime, introProgress, camera: cameraFrame, hoveredId });
    if (dissolveActive && dissolveState) {
      const progress = Math.min(1, (now - dissolveStartedAt) / 3200);
      if (!reducedMotion) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.82, progress * 1.1);
        ctx.fillStyle = '#eee7d8';
        ctx.fillRect(0, 0, 1920, 1080);
        ctx.restore();
      }
      drawFireworks(ctx, dissolveState, progress, { reducedMotion });
      if (progress >= 1) finishDissolve(now);
    }
  }
  requestAnimationFrame(frameLoop);
}

bootstrap();
requestAnimationFrame(frameLoop);
