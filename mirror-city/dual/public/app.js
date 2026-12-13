import { PERSPECTIVES, normalizePerspective } from './perspective.js';

const params = new URLSearchParams(location.search);
let current = normalizePerspective(params.get('perspective'));
const buttons = [...document.querySelectorAll('button[data-perspective]')];
const frames = [...document.querySelectorAll('iframe[data-perspective]')];
const announcer = document.querySelector('#perspective-announcer');

function setPerspective(next, updateUrl = true) {
  current = normalizePerspective(next);
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.perspective === current)));
  frames.forEach((frame) => frame.classList.toggle('is-active', frame.dataset.perspective === current));
  const perspective = PERSPECTIVES[current];
  if (updateUrl) history.replaceState(null, '', `?perspective=${current}`);
  announcer.textContent = `${perspective.label}. ${perspective.lens}.`;
}

buttons.forEach((button) => button.addEventListener('click', () => setPerspective(button.dataset.perspective)));
window.addEventListener('keydown', (event) => {
  if (event.key === '1') setPerspective('cn-us');
  if (event.key === '2') setPerspective('us-cn');
});
setPerspective(current, false);
