import { COPY } from './copy.js';

export function countryPillMarkup(country) {
  const unavailable = country.status !== 'active';
  const statusLabel = country.availability === 'unavailable' ? COPY.archiveUnavailable : COPY.archivePending;
  return unavailable
    ? `<button class="country-pill country-pill--unavailable" type="button" data-country-id="${country.id}" disabled aria-disabled="true" aria-label="${country.name}: ${statusLabel}" title="${statusLabel}">${country.name.toUpperCase()}</button>`
    : `<button class="country-pill" type="button" data-country-id="${country.id}">${country.name.toUpperCase()}</button>`;
}

export function renderExplore(root, { countries, onCountry, onBlindTest, onCompare }) {
  root.innerHTML = `
    <section class="explore">
      <p class="eyebrow">${COPY.subtitle}</p>
      <h1>${COPY.title}</h1>
      <p class="explore-prompt">Select an active G20 member or institutional seat on the map, or choose one below.</p>
      <div class="country-pills">
        ${countries.map(countryPillMarkup).join('')}
      </div>
      <div class="term-actions">
        <button class="text-button blind-return" type="button">${COPY.startBlindTest}</button>
        <button class="text-button compare-open" type="button">COMPARE TWO ARCHIVES</button>
      </div>
      <p class="disclaimer">${COPY.disclaimer}</p>
    </section>
  `;
  root.querySelectorAll('[data-country-id]:not([disabled])').forEach((button) => {
    button.addEventListener('click', () => {
      const country = countries.find((item) => item.id === button.dataset.countryId);
      if (country?.status === 'active') onCountry(country);
    });
  });
  root.querySelector('.blind-return').addEventListener('click', onBlindTest);
  root.querySelector('.compare-open').addEventListener('click', onCompare);
}
