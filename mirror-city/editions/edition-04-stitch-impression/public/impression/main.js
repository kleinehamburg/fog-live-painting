import { hashString } from '../../../../shared/deterministic.js';
import { buildImpression } from './engine.js';
import { drawImpression } from './renderer.js';
import { drawMistDissolve, sampleMistDissolve } from './mist-dissolve.js';

const canvas = document.querySelector('#canvas'), ctx = canvas.getContext('2d'), $ = (id) => document.getElementById(id);
let snapshot = null, impression = null, userPaused = false, perspectiveActive = true, time = 0, last = performance.now(), introStarted = performance.now(), replay = 0, dissolving = false, mistSource = null, mistStarted = 0;
const paused = () => userPaused || !perspectiveActive;
const setStatus = (status) => { $('status').textContent = status === 'live' ? 'LIVE' : status === 'cached' ? 'CACHED' : 'DEMO'; };
function updateForms() { if (impression) $('forms').innerHTML = [`DAUBS ${impression.strokes.length}`, `SCENE ${impression.sceneKey.replaceAll('-', ' ')}`, `LIGHT ${impression.light}`, `REFLECTION ${Math.round(impression.reflection * 100)}%`].map((item) => `<span>${item}</span>`).join(''); }
function apply(next) { snapshot = next; impression = buildImpression(next); introStarted = performance.now(); replay = 0; dissolving = false; mistSource = null; $('dissolve').disabled = false; $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET'; setStatus(next.status); $('sourceName').textContent = `SOURCE · ${String(next.source.name).toUpperCase()}`; $('theme').textContent = next.theme.label; $('headline').textContent = next.article.title; $('detailTitle').textContent = next.article.title; $('summary').textContent = next.article.summary; $('detailSource').textContent = `Source · ${next.source.name}`; $('date').textContent = next.day; $('themeDetail').textContent = next.theme.label; $('reasoning').textContent = `Matched terms: ${next.reasoning.matchedTerms.join(', ') || 'structural fallback'}. Palette, light, reflection and brush density are derived from this report.`; updateForms(); const link = $('articleLink'); if (/^https?:\/\//.test(next.article.url)) { link.href = next.article.url; link.style.display = 'inline-block'; } else link.style.display = 'none'; }
async function api(path, options) { return (await fetch(path, options)).json(); }
function finishMist() { replay += 1; impression = buildImpression({ ...snapshot, seed: hashString(`${snapshot.seed}:${snapshot.theme.id}:${replay}`) }); introStarted = performance.now(); dissolving = false; mistSource = null; $('dissolve').disabled = false; $('dissolve').firstElementChild.textContent = 'DISSOLVE & REINTERPRET'; updateForms(); $('toast').textContent = 'The image has dissolved into air. A new impression forms from the same report.'; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 2600); }
function regenerate() { if (dissolving || !impression) return; dissolving = true; $('dissolve').disabled = true; $('dissolve').firstElementChild.textContent = 'BLURRING INTO MIST…'; mistSource = document.createElement('canvas'); mistSource.width = 1920; mistSource.height = 1080; mistSource.getContext('2d').drawImage(canvas, 0, 0); mistStarted = performance.now(); }
function render(now) { const delta = paused() || dissolving ? 0 : Math.min(0.05, (now - last) / 1000); last = now; time += delta; if (impression) { if (dissolving && mistSource) { const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches, duration = reducedMotion ? 1100 : 4600, progress = Math.min(1, (now - mistStarted) / duration); drawMistDissolve(ctx, mistSource, sampleMistDissolve(impression.seed, progress, { reducedMotion }), impression.palette); if (progress >= 1) finishMist(); } else drawImpression(ctx, impression, { time, intro: Math.min(1, (now - introStarted) / 1800) }); } requestAnimationFrame(render); }
$('story').onclick = () => { $('details').classList.add('open'); $('details').setAttribute('aria-hidden', 'false'); };
$('close').onclick = () => { $('details').classList.remove('open'); $('details').setAttribute('aria-hidden', 'true'); };
$('pause').onclick = () => { userPaused = !userPaused; $('pause').textContent = userPaused ? 'Resume' : 'Pause'; };
$('hide').onclick = () => document.body.classList.toggle('hidden');
$('dissolve').onclick = regenerate;
$('refresh').onclick = async () => apply(await api('./api/refresh', { method: 'POST' }));
$('demo').onclick = async () => apply(await api('./api/world?demo=1'));
window.addEventListener('keydown', (event) => { if (event.code === 'Space') { event.preventDefault(); $('pause').click(); } if (event.key.toLowerCase() === 'd') regenerate(); });
window.addEventListener('message', (event) => { if (event.origin === location.origin && event.data?.type === 'perspective') perspectiveActive = event.data.value === 'fr-cn' && event.data.active === true; });
apply(await api('./api/world')); requestAnimationFrame(render);
