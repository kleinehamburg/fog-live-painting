import { COPY } from './copy.js';
import { renderZodiacSealPattern } from './zodiac-seals.js';

export function renderLanding(root, { onStart, onExplore }) {
  root.innerHTML = `
    <section class="landing">
      ${renderZodiacSealPattern()}
      <div class="landing-content">
        <p class="eyebrow">${COPY.subtitle}</p>
        <h1 class="display-title">${COPY.title}</h1>
        <p class="landing-question">${COPY.landingQuestion}</p>
        <div class="term-actions">
          <button class="primary-button begin-test" type="button">${COPY.startBlindTest}</button>
          <button class="text-button explore-map" type="button">EXPLORE THE MAP</button>
        </div>
        <p class="disclaimer">${COPY.disclaimer}</p>
      </div>
      <p class="zodiac-credit">SMALL SEAL TYPEFACE · CHONG XI / ACADEMIA SINICA</p>
    </section>
  `;
  root.querySelector('.begin-test').addEventListener('click', onStart);
  root.querySelector('.explore-map').addEventListener('click', onExplore);
}
