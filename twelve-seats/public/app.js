import { createInitialState, transition, attachAudit } from './state.js';
import { COPY } from './ui/copy.js';
import { loadJson, enrichLeader, sortLeaders } from './core/data.js';
import { buildPrologueViewModel, buildDossierModel, formatTerm } from './core/presentation.js';
import { buildAuditModel } from './core/prediction.js';
import { buildComparison } from './core/comparison.js';
import { buildAuditCard, saveAuditCard } from './core/audit-card.js';
import { renderWorldMap } from './ui/map.js';
import { renderLanding } from './ui/landing.js';
import { renderExplore } from './ui/explore.js';
import { renderBlindTest } from './ui/blind-test.js';
import { renderReveal } from './ui/reveal.js';
import { renderDossier } from './ui/dossier.js';
import { renderAudit } from './ui/audit.js';
import { renderCompare } from './ui/compare.js';
import { buildForecastModel, renderForecast } from './ui/forecast.js';

const root = document.querySelector('#ui-layer');
const svg = document.querySelector('#world-map');
let mapController = null;

function renderArchiveOffline() {
  root.innerHTML = `
    <section class="offline">
      <p class="eyebrow">${COPY.archiveOffline}</p>
      <h1>${COPY.title}</h1>
      <p>Local archive data could not be loaded.</p>
      <button class="primary-button" type="button">RETRY</button>
      <p class="disclaimer">${COPY.disclaimer}</p>
    </section>
  `;
  root.querySelector('button').addEventListener('click', () => location.reload());
}

window.addEventListener('unhandledrejection', renderArchiveOffline);

const [countries, zodiac, mapPaths, diplomaticEvents, prologue] = await Promise.all([
  loadJson('./data/countries.json'),
  loadJson('./data/zodiac.json'),
  loadJson('./data/map-paths.json'),
  loadJson('./data/diplomatic.json'),
  loadJson('./data/prologue.json')
]);

const archiveDefinitions = [
  { countryId: 'usa', leadersFile: 'us', eventsFile: 'us', defaultTermId: prologue.termId },
  { countryId: 'gbr', leadersFile: 'uk', eventsFile: 'uk', defaultTermId: 'uk-thatcher-1979' },
  { countryId: 'fra', leadersFile: 'france', eventsFile: 'france', defaultTermId: 'fr-macron-2017' },
  { countryId: 'rus', leadersFile: 'russia', eventsFile: 'russia', defaultTermId: 'ru-putin-2012' },
  { countryId: 'chn', leadersFile: 'china', eventsFile: 'china', defaultTermId: 'cn-xi-2012' },
  { countryId: 'deu', leadersFile: 'germany', eventsFile: 'germany', defaultTermId: 'de-merz-2025' },
  { countryId: 'jpn', leadersFile: 'japan', eventsFile: 'japan', defaultTermId: 'jp-takaichi-2025' },
  { countryId: 'ind', leadersFile: 'india', eventsFile: 'india', defaultTermId: 'in-modi-2014' },
  { countryId: 'can', leadersFile: 'canada', eventsFile: 'canada', defaultTermId: 'ca-carney-2025' },
  { countryId: 'aus', leadersFile: 'australia', eventsFile: 'australia', defaultTermId: 'au-albanese-2022' },
  { countryId: 'ita', leadersFile: 'italy', eventsFile: 'italy', defaultTermId: 'it-meloni-2022' },
  { countryId: 'bra', leadersFile: 'brazil', eventsFile: 'brazil', defaultTermId: 'br-lula-2023' },
  { countryId: 'mex', leadersFile: 'mexico', eventsFile: 'mexico', defaultTermId: 'mx-sheinbaum-2024' },
  { countryId: 'arg', leadersFile: 'argentina', eventsFile: 'argentina', defaultTermId: 'ar-milei-2023' },
  { countryId: 'kor', leadersFile: 'south-korea', eventsFile: 'south-korea', defaultTermId: 'kr-lee-jae-myung-2025' },
  { countryId: 'idn', leadersFile: 'indonesia', eventsFile: 'indonesia', defaultTermId: 'id-prabowo-2024' },
  { countryId: 'tur', leadersFile: 'turkey', eventsFile: 'turkey', defaultTermId: 'tr-erdogan-2018' },
  { countryId: 'sau', leadersFile: 'saudi-arabia', eventsFile: 'saudi-arabia', defaultTermId: 'sa-mbs-2022' },
  { countryId: 'zaf', leadersFile: 'south-africa', eventsFile: 'south-africa', defaultTermId: 'za-ramaphosa-2018' },
  { countryId: 'eu', leadersFile: 'eu', eventsFile: 'eu', defaultTermId: 'eu-von-der-leyen-2019' },
  { countryId: 'au', leadersFile: 'au', eventsFile: 'au', defaultTermId: 'au-youssouf-2025' }
];

const activeCountryIds = new Set(countries.filter((country) => country.status === 'active').map((country) => country.id));
const activeArchivePayloads = await Promise.all(
  archiveDefinitions
    .filter((definition) => activeCountryIds.has(definition.countryId))
    .map(async (definition) => ({
      definition,
      leadersRaw: await loadJson(`./data/leaders/${definition.leadersFile}.json`),
      events: await loadJson(`./data/events/${definition.eventsFile}.json`)
    }))
);

const archives = Object.fromEntries(activeArchivePayloads.map(({ definition, leadersRaw, events }) => {
  const country = countries.find((item) => item.id === definition.countryId);
  return [definition.countryId, {
    country,
    leaders: sortLeaders(leadersRaw.map(enrichLeader)),
    events,
    defaultTermId: definition.defaultTermId
  }];
}));

const getArchive = (countryId) => archives[countryId] ?? archives.usa;
const prologueArchive = archives.usa;
const prologueModel = buildPrologueViewModel({ leaders: prologueArchive.leaders, events: prologueArchive.events, prologue, zodiac });
let state = createInitialState();

function render() {
  const stage = document.querySelector('#stage');
  const split = ['EXPLORE', 'DOSSIER', 'AUDIT', 'FORECAST', 'COMPARE'].includes(state.phase);
  stage.classList.toggle('is-split', split);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  mapController?.clearComparison();

  if (state.phase === 'LANDING') {
    renderLanding(root, {
      onStart: () => {
        state = transition(state, { type: 'START_BLIND_TEST', payload: { countryId: 'usa', termId: prologue.termId } });
        render();
      },
      onExplore: () => {
        state = transition(state, { type: 'OPEN_MAP' });
        render();
      }
    });
    return;
  }

  if (state.phase === 'BLIND_TEST') {
    renderBlindTest(root, {
      model: prologueModel,
      onGuess: ({ guess, confidence }) => {
        state = transition(state, { type: 'SUBMIT_GUESS', payload: { guess, confidence } });
        const target = prologueArchive.leaders.find((term) => term.id === prologue.termId);
        state = attachAudit(state, buildAuditModel({ history: prologueArchive.leaders, target, events: prologueArchive.events }));
        render();
      }
    });
    return;
  }

  if (state.phase === 'REVEAL') {
    renderReveal(root, {
      model: prologueModel,
      guess: state.guess,
      confidence: state.confidence,
      systemResult: state.systemResult,
      onOpenDossier: () => {
        state = transition(state, { type: 'OPEN_DOSSIER' });
        render();
      }
    });
    return;
  }

  if (state.phase === 'EXPLORE') {
    renderExplore(root, {
      countries,
      onCountry: (country) => {
        if (country.status !== 'active') return;
        const archive = getArchive(country.id);
        state = transition(state, { type: 'OPEN_COUNTRY', payload: { countryId: country.id, termId: archive.defaultTermId } });
        render();
      },
      onBlindTest: () => {
        state = transition(state, { type: 'START_BLIND_TEST', payload: { countryId: 'usa', termId: prologue.termId } });
        render();
      },
      onCompare: () => {
        state = transition(state, { type: 'OPEN_COMPARE' });
        render();
      }
    });
    return;
  }

  if (state.phase === 'COMPARE') {
    const activeCountries = countries.filter((country) => country.status === 'active');
    const archiveA = getArchive(state.compareCountryA);
    const archiveB = getArchive(state.compareCountryB);
    const comparison = archiveA.country.id !== archiveB.country.id
      ? buildComparison({ countryA: archiveA.country, countryB: archiveB.country, leadersA: archiveA.leaders, leadersB: archiveB.leaders, diplomaticEvents })
      : null;
    if (comparison) mapController?.setComparison(archiveA.country.iso3, archiveB.country.iso3);
    const chooseAlternative = (selectedId) => activeCountries.find((country) => country.id !== selectedId)?.id ?? selectedId;
    renderCompare(root, {
      countries: activeCountries,
      comparison,
      countryAId: archiveA.country.id,
      countryBId: archiveB.country.id,
      onSelectA: (countryId) => {
        const nextB = countryId === state.compareCountryB ? chooseAlternative(countryId) : state.compareCountryB;
        state = { ...state, compareCountryA: countryId, compareCountryB: nextB };
        render();
      },
      onSelectB: (countryId) => {
        const nextA = countryId === state.compareCountryA ? chooseAlternative(countryId) : state.compareCountryA;
        state = { ...state, compareCountryA: nextA, compareCountryB: countryId };
        render();
      },
      onOpenMap: () => {
        state = transition(state, { type: 'OPEN_MAP' });
        render();
      }
    });
    return;
  }

  if (state.phase === 'DOSSIER') {
    const archive = getArchive(state.selectedCountryId);
    const selectedTermId = state.selectedTermId ?? archive.defaultTermId;
    const dossier = buildDossierModel({ country: archive.country, leaders: archive.leaders, events: archive.events, selectedTermId, showGhost: state.showGhost });
    const selectedTerm = archive.leaders.find((term) => term.id === selectedTermId) ?? archive.leaders.find((term) => term.id === archive.defaultTermId);
    renderDossier(root, {
      model: dossier,
      onSelectTerm: (termId) => {
        state = { ...state, selectedTermId: termId };
        render();
      },
      onOpenAudit: () => {
        const audit = buildAuditModel({ history: archive.leaders, target: selectedTerm, events: archive.events });
        state = transition(state, { type: 'OPEN_AUDIT' });
        state = attachAudit(state, audit);
        render();
      },
      onOpenForecast: () => {
        state = transition(state, { type: 'OPEN_FORECAST' });
        render();
      },
      onOpenMap: () => {
        state = transition(state, { type: 'OPEN_MAP' });
        render();
      },
      onToggleGhost: () => {
        const nextShowGhost = !state.showGhost;
        const selected = archive.leaders.find((item) => item.id === state.selectedTermId);
        const nextTermId = !nextShowGhost && selected?.layer === 'ghost' ? archive.defaultTermId : state.selectedTermId;
        state = { ...state, showGhost: nextShowGhost, selectedTermId: nextTermId };
        render();
      }
    });
    return;
  }

  if (state.phase === 'AUDIT') {
    const archive = getArchive(state.selectedCountryId);
    const target = archive.leaders.find((term) => term.id === state.selectedTermId) ?? archive.leaders.find((term) => term.id === archive.defaultTermId);
    renderAudit(root, {
      model: state.lastAudit,
      sourceIds: target.sourceIds,
      onNewTest: () => {
        state = transition(state, { type: 'START_BLIND_TEST', payload: { countryId: 'usa', termId: prologue.termId } });
        render();
      },
      onSave: () => {
        const card = buildAuditCard({
          model: { countryName: archive.country.name, termLabel: formatTerm(target) },
          guess: state.guess,
          confidence: state.confidence,
          audit: state.lastAudit,
          sourceIds: target.sourceIds
        });
        saveAuditCard(card);
        root.querySelector('.save-audit').textContent = 'AUDIT CARD SAVED';
      },
      onBack: () => {
        state = transition(state, { type: 'OPEN_DOSSIER' });
        render();
      },
      onOpenMap: () => {
        state = transition(state, { type: 'OPEN_MAP' });
        render();
      }
    });
    return;
  }

  if (state.phase === 'FORECAST') {
    const archive = getArchive(state.selectedCountryId);
    const targetYear = state.forecastYear ?? 2029;
    const forecast = buildForecastModel({ country: archive.country, history: archive.leaders, events: archive.events, targetYear });
    renderForecast(root, {
      model: forecast,
      onRun: (year) => {
        state = { ...state, forecastYear: year };
        render();
      },
      onBack: () => {
        state = transition(state, { type: 'OPEN_DOSSIER' });
        render();
      },
      onOpenMap: () => {
        state = transition(state, { type: 'OPEN_MAP' });
        render();
      }
    });
  }
}

mapController = renderWorldMap(svg, {
  mapPaths,
  countries,
  onCountry: (country) => {
    if (country.status !== 'active') return;
    const archive = getArchive(country.id);
    state = transition(state, { type: 'OPEN_COUNTRY', payload: { countryId: country.id, termId: archive.defaultTermId } });
    render();
  },
  onPending: (country) => {
    let toast = root.querySelector('.pending-toast');
    if (!toast) {
      toast = document.createElement('p');
      toast.className = 'pending-toast';
      root.append(toast);
    }
    toast.textContent = `${country.name}: ${country.availability === 'unavailable' ? COPY.archiveUnavailable : COPY.archivePending}`;
  }
});

render();

function startAtmosphere() {
  const canvas = document.querySelector('#atmosphere');
  const stage = document.querySelector('#stage');
  const context = canvas?.getContext('2d');
  if (!canvas || !stage || !context || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let width = 0;
  let height = 0;
  let stars = [];
  const resize = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    stars = Array.from({ length: 90 }, (_, index) => ({
      x: (index * 137.5) % width,
      y: (index * 83.7) % height,
      radius: 0.35 + (index % 5) * 0.16,
      phase: index * 0.71
    }));
  };
  const draw = (time) => {
    context.clearRect(0, 0, width, height);
    for (const star of stars) {
      const alpha = 0.08 + 0.12 * (0.5 + 0.5 * Math.sin(time * 0.00025 + star.phase));
      context.beginPath();
      context.fillStyle = `rgba(236, 229, 213, ${alpha})`;
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    requestAnimationFrame(draw);
  };
  resize();
  addEventListener('resize', resize);
  requestAnimationFrame(draw);
}

startAtmosphere();
