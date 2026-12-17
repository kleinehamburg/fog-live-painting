import { PERSPECTIVES, normalizePerspective } from './perspectives.js';

const params = new URLSearchParams(location.search);
let current = normalizePerspective(params.get('perspective'));
const buttons = [...document.querySelectorAll('button[data-perspective]')];
const frames = [...document.querySelectorAll('iframe[data-perspective]')];
const announcer = document.querySelector('#perspective-announcer');

function notify() {
  frames.forEach((frame) => frame.contentWindow?.postMessage({
    type: 'perspective',
    value: frame.dataset.perspective,
    active: frame.dataset.perspective === current
  }, location.origin));
}

function set(next, update = true) {
  current = normalizePerspective(next);
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.perspective === current)));
  frames.forEach((frame) => frame.classList.toggle('is-active', frame.dataset.perspective === current));
  const perspective = PERSPECTIVES[current];
  if (update) history.replaceState(null, '', `?perspective=${current}`);
  announcer.textContent = `${perspective.label}. ${perspective.lens}.`;
  notify();
}

buttons.forEach((button) => button.addEventListener('click', () => set(button.dataset.perspective)));
frames.forEach((frame) => frame.addEventListener('load', notify));
window.addEventListener('keydown', (event) => {
  if (event.key === '1') set('cn-it');
  if (event.key === '2') set('it-cn');
});
window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'shell-key') return;
  if (event.data.key === '1') set('cn-it');
  if (event.data.key === '2') set('it-cn');
});
set(current, false);
