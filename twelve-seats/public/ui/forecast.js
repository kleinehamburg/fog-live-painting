import { COPY } from './copy.js';
import { signFromYear } from '../core/zodiac.js';
import { predictSign } from '../core/prediction.js';

export function buildForecastModel({ country, history, events, targetYear }) {
  const termSign = signFromYear(targetYear);
  const target = {
    countryId: country.id,
    termId: `forecast-${country.id}-${targetYear}`,
    startDate: `${targetYear}-01-01`,
    termSign
  };
  return { country, targetYear, termSign, prediction: predictSign({ history, target, events, mode: 'blind' }) };
}

export function renderForecast(root, { model, onRun, onBack, onOpenMap }) {
  const prediction = model.prediction;
  root.innerHTML = `
    <section class="forecast">
      <p class="eyebrow">${COPY.artisticForecast}</p>
      <h2>${model.country.name}</h2>
      <label>TARGET YEAR <input id="forecast-year" type="number" min="2026" max="2040" value="${model.targetYear}"></label>
      <button class="primary-button run-forecast" type="button">RUN ARTISTIC FORECAST</button>
      <p class="term-label">TERM SIGN: ${model.termSign.toUpperCase()}</p>
      <ol class="zodiac-wheel">${prediction.ranked.map((item, index) => `<li style="--i:${index}" title="${item.sign.toUpperCase()} ${(item.probability * 100).toFixed(1)}%"><span>${item.sign.toUpperCase()}</span><strong>${(item.probability * 100).toFixed(1)}%</strong></li>`).join('')}</ol>
      <p class="disclaimer">${COPY.disclaimer}</p>
      <div class="term-actions">
        <button class="text-button back-button" type="button">BACK TO DOSSIER</button>
        <button class="text-button map-forecast" type="button">BACK TO MAP</button>
      </div>
    </section>
  `;
  root.querySelector('.run-forecast').addEventListener('click', () => onRun(Number(root.querySelector('#forecast-year').value)));
  root.querySelector('.back-button').addEventListener('click', onBack);
  root.querySelector('.map-forecast').addEventListener('click', onOpenMap);
}
