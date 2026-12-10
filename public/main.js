import { FogRenderer } from './fog-renderer.js';
import { FallbackPainter } from './fallback-painter.js';
import { createHud } from './hud.js';
import { createLocalDemo } from './local-demo.js';

const stage = document.querySelector('#stage');
const fogCanvas = document.querySelector('#fog');
const fallbackCanvas = document.querySelector('#fallback');
const hud = createHud(stage);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const DATA_URL = new URL('./data/fog.json', document.baseURI);

let renderer = null;
let fallback = null;
let currentData = createLocalDemo();
let lastPayload = null;
let frameRequest = 0;
let fetchPending = false;
let lastPointer = null;

try {
  renderer = new FogRenderer(fogCanvas);
  renderer.setReducedMotion(reducedMotion.matches);
  renderer.setData(currentData, { immediate: true });
  stage.dataset.renderer = 'webgl2';
} catch (error) {
  console.warn('WebGL2 unavailable, using Canvas 2D fallback.', error);
  fallback = new FallbackPainter(fallbackCanvas);
  fallback.setData(currentData);
  fallbackCanvas.classList.add('is-visible');
  stage.dataset.renderer = 'canvas2d';
  hud.setConnection('demo');
}

async function loadFogData() {
  if (fetchPending) return;
  fetchPending = true;
  try {
    const response = await fetch(`${DATA_URL.href}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(12_000)
    });
    if (!response.ok) throw new Error(`Air data request returned ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data.stations) || !Number.isFinite(data.meanPm25)) {
      throw new Error('Air data payload is malformed');
    }

    const firstPayload = lastPayload === null;
    lastPayload = data;
    currentData = data;
    renderer?.setData(data, { immediate: firstPayload });
    fallback?.setData(data);
    hud.update(data);
  } catch (error) {
    console.warn('Unable to load live air data.', error);
  } finally {
    fetchPending = false;
  }

  if (!lastPayload) {
    currentData = createLocalDemo();
    renderer?.setData(currentData);
    fallback?.setData(currentData);
    hud.update(currentData);
    hud.setConnection('offline');
  }
}

function normalizedPointer(event) {
  const bounds = stage.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (event.clientX - bounds.left) / bounds.width)),
    y: Math.min(1, Math.max(0, 1 - (event.clientY - bounds.top) / bounds.height))
  };
}

function animate(timestamp) {
  renderer?.frame(timestamp);
  fallback?.frame(timestamp);
  frameRequest = requestAnimationFrame(animate);
}

function startAnimation() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  if (renderer) renderer.lastTimestamp = 0;
  if (fallback) fallback.last = 0;
  frameRequest = requestAnimationFrame(animate);
}

stage.addEventListener('pointermove', (event) => {
  const pointer = normalizedPointer(event);
  const travel = lastPointer
    ? Math.hypot(pointer.x - lastPointer.x, pointer.y - lastPointer.y)
    : 0;
  lastPointer = pointer;
  renderer?.setPointer(pointer.x, pointer.y, Math.min(0.72, travel * 4.8));
  fallback?.setPointer(pointer.x, pointer.y);
  hud.showFromActivity();
}, { passive: true });

stage.addEventListener('pointerdown', (event) => {
  const pointer = normalizedPointer(event);
  renderer?.pulse(pointer.x, pointer.y);
  fallback?.pulseAt(pointer.x, pointer.y);
  hud.showFromActivity();
}, { passive: true });

window.addEventListener('keydown', (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key.toLowerCase() === 'h') {
    hud.toggle();
  } else if (event.key.toLowerCase() === 'f') {
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      stage.requestFullscreen?.();
    }
  }
});

reducedMotion.addEventListener('change', (event) => {
  renderer?.setReducedMotion(event.matches);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  } else {
    startAnimation();
  }
});

window.addEventListener('pagehide', () => {
  hud.dispose();
  cancelAnimationFrame(frameRequest);
});

startAnimation();
loadFogData();
setInterval(loadFogData, 60_000);
