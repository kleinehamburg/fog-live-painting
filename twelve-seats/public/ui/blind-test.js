import { COPY } from './copy.js';

export function renderBlindTest(root, { model, onGuess }) {
  root.innerHTML = `
    <section class="blind-test">
      <p class="eyebrow">CASE 01</p>
      <h2>${model.countryName}</h2>
      <p class="term-label">${model.termLabel}</p>
      <div class="evidence-grid">
        ${model.evidence.map((item) => `<article class="evidence-card"><span>${item.axis.toUpperCase()}</span><strong>${item.label}</strong></article>`).join('')}
      </div>
      <p class="prompt">Choose the Birth Sign.</p>
      <div class="sign-arc" role="listbox" aria-label="Choose a Birth Sign">
        ${model.signs.map((sign) => `<button class="sign-seal" type="button" role="option" data-sign="${sign}">${sign.toUpperCase()}</button>`).join('')}
      </div>
      <div class="confidence-row" aria-label="Confidence">
        <button type="button" data-confidence="low">LOW</button>
        <button type="button" data-confidence="medium" class="is-selected">MEDIUM</button>
        <button type="button" data-confidence="high">HIGH</button>
      </div>
      <p class="disclaimer">${COPY.disclaimer}</p>
    </section>
  `;
  let selectedSign = null;
  let confidence = 'medium';
  root.querySelectorAll('[data-sign]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedSign = button.dataset.sign;
      root.querySelectorAll('[data-sign]').forEach((item) => item.classList.toggle('is-selected', item === button));
      root.querySelector('[data-submit]')?.remove();
      const submit = document.createElement('button');
      submit.type = 'button';
      submit.dataset.submit = 'true';
      submit.className = 'primary-button submit-guess';
      submit.textContent = `SUBMIT ${selectedSign.toUpperCase()}`;
      submit.addEventListener('click', () => onGuess({ guess: selectedSign, confidence }));
      root.querySelector('.blind-test').append(submit);
    });
  });
  root.querySelectorAll('[data-confidence]').forEach((button) => {
    button.addEventListener('click', () => {
      confidence = button.dataset.confidence;
      root.querySelectorAll('[data-confidence]').forEach((item) => item.classList.toggle('is-selected', item === button));
    });
  });
}
