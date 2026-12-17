import { hashString } from '../../../../shared/deterministic.js';
import { planEmbroideryScene } from './planner.js';
import { drawEmbroideryScene } from './renderer.js';
import { drawThreadPull, planThreadPull, sampleThreadPull } from './thread-pull.js';

const canvas = document.querySelector('#canvas'), ctx = canvas.getContext('2d'), $ = (id) => document.getElementById(id);
let snapshot = null, scene = null, userPaused = false, perspectiveActive = true, time = 0, last = performance.now(), introStarted = performance.now(), replay = 0, dissolving = false, pullPlan = null, pullStarted = 0;
const paused = () => userPaused || !perspectiveActive;
const setStatus = (status) => { $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO'; };
function apply(next) { snapshot = next; scene = planEmbroideryScene(next); introStarted = performance.now(); replay = 0; dissolving = false; pullPlan = null; $('dissolve').disabled = false; $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET'; setStatus(next.status); $('sourceName').textContent = `SOURCE · ${String(next.source.name).toUpperCase()}`; $('theme').textContent = next.theme.label; $('headline').textContent = next.article.title; $('detailTitle').textContent = next.article.title; $('summary').textContent = next.article.summary; $('detailSource').textContent = `Source · ${next.source.name}`; $('date').textContent = next.day; $('themeDetail').textContent = next.theme.label; $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Silk palette, stitch density and motifs are derived from this report.`; const link = $('articleLink'); if (/^https?:\/\//.test(next.article.url)) { link.href = next.article.url; link.style.display = 'inline-block'; } else link.style.display = 'none'; }
async function api(path, options) { return (await fetch(path, options)).json(); }
function finishPull() { replay += 1; scene = planEmbroideryScene({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) }); introStarted = performance.now(); dissolving = false; pullPlan = null; $('dissolve').disabled = false; $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET'; $('toast').textContent = 'The silk thread has left the frame. New stitches form from the same report.'; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 2600); }
function regenerate() { if (dissolving || !scene) return; dissolving = true; $('dissolve').disabled = true; $('dissolve').firstElementChild.textContent = 'PULLING THE SILK…'; pullPlan = planThreadPull(scene); pullStarted = performance.now(); }
function render(now) { const delta = paused() || dissolving ? 0 : Math.min(0.05, (now - last) / 1000); last = now; time += delta; if (scene) { if (dissolving && pullPlan) { const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches, duration = reducedMotion ? 1100 : 4600, progress = Math.min(1, (now - pullStarted) / duration); drawThreadPull(ctx, pullPlan, sampleThreadPull(pullPlan, progress, { reducedMotion })); if (progress >= 1) finishPull(); } else drawEmbroideryScene(ctx, scene, { time, intro: Math.min(1, (now - introStarted) / 1800) }); } requestAnimationFrame(render); }
$('story').onclick = () => { $('details').classList.add('open'); $('details').setAttribute('aria-hidden', 'false'); };
$('close').onclick = () => { $('details').classList.remove('open'); $('details').setAttribute('aria-hidden', 'true'); };
$('pause').onclick = () => { userPaused = !userPaused; $('pause').textContent = userPaused ? 'Resume' : 'Pause'; };
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => { if (event.code === 'Space') { event.preventDefault(); $('pause').click(); } if (event.key.toLowerCase() === 'd') regenerate(); });
window.addEventListener('message', (event) => { if (event.origin === location.origin && event.data?.type === 'perspective') perspectiveActive = event.data.value === 'cn-fr' && event.data.active === true; });
apply(await api('./api/world')); requestAnimationFrame(render);
