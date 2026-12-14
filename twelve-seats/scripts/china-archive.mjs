import { access, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const CHINA_ID = 'chn';
const CHINA_FILES = ['leaders.json', 'events.json', 'diplomatic.json', 'sources.json'];

const exists = async (path) => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));

const writeJson = async (path, value) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
};

const readJsonFiles = async (directory, excludedBasename) => {
  let names = [];
  try {
    names = (await readdir(directory)).filter((name) => name.endsWith('.json') && name !== excludedBasename);
  } catch {
    return [];
  }
  return Promise.all(names.map((name) => readJson(resolve(directory, name))));
};

const collectSourceIds = (items, target = new Set()) => {
  for (const item of items) {
    for (const sourceId of item?.sourceIds ?? []) target.add(sourceId);
  }
  return target;
};

export const isChinaDiplomaticEvent = (event) =>
  event?.countryA === CHINA_ID || event?.countryB === CHINA_ID;

export function pathsFor(rootDir = DEFAULT_ROOT) {
  const workspace = resolve(rootDir);
  const publicRoot = resolve(workspace, 'public');
  const dataRoot = resolve(publicRoot, 'data');
  const archiveRoot = resolve(workspace, 'private', 'china-archive');
  return {
    workspace,
    publicRoot,
    dataRoot,
    archiveRoot,
    publicCountries: resolve(dataRoot, 'countries.json'),
    publicDiplomatic: resolve(dataRoot, 'diplomatic.json'),
    publicSources: resolve(dataRoot, 'sources.json'),
    publicLeaders: resolve(dataRoot, 'leaders', 'china.json'),
    publicEvents: resolve(dataRoot, 'events', 'china.json'),
    publicLeadersDir: resolve(dataRoot, 'leaders'),
    publicEventsDir: resolve(dataRoot, 'events'),
    archiveLeaders: resolve(archiveRoot, 'leaders.json'),
    archiveEvents: resolve(archiveRoot, 'events.json'),
    archiveDiplomatic: resolve(archiveRoot, 'diplomatic.json'),
    archiveSources: resolve(archiveRoot, 'sources.json')
  };
}

export async function loadChinaArchive({ rootDir = DEFAULT_ROOT } = {}) {
  const paths = pathsFor(rootDir);
  const files = [paths.archiveLeaders, paths.archiveEvents, paths.archiveDiplomatic, paths.archiveSources];
  if (!(await Promise.all(files.map(exists))).every(Boolean)) return null;
  const [leaders, events, diplomatic, sources] = await Promise.all(files.map(readJson));
  return { leaders, events, diplomatic, sources, paths };
}

export async function getChinaArchiveStatus({ rootDir = DEFAULT_ROOT } = {}) {
  const paths = pathsFor(rootDir);
  const archivePresence = await Promise.all(CHINA_FILES.map((name) => exists(resolve(paths.archiveRoot, name))));
  const countries = await exists(paths.publicCountries) ? await readJson(paths.publicCountries) : [];
  const china = countries.find((country) => country.id === CHINA_ID) ?? null;
  return {
    archivePresent: archivePresence.every(Boolean),
    archiveFiles: Object.fromEntries(CHINA_FILES.map((name, index) => [name, archivePresence[index]])),
    publicDataPresent: (await exists(paths.publicLeaders)) || (await exists(paths.publicEvents)),
    countryStatus: china?.status ?? null,
    availability: china?.availability ?? null
  };
}

async function identifyChinaOnlySourceIds(paths, diplomatic, chinaLeaders, chinaEvents, archivedDiplomatic) {
  const chinaRefs = collectSourceIds(chinaLeaders);
  collectSourceIds(chinaEvents, chinaRefs);
  collectSourceIds(archivedDiplomatic, chinaRefs);

  const otherLeaders = await readJsonFiles(paths.publicLeadersDir, 'china.json');
  const otherEvents = await readJsonFiles(paths.publicEventsDir, 'china.json');
  const otherRefs = collectSourceIds(otherLeaders);
  collectSourceIds(otherEvents, otherRefs);
  collectSourceIds(diplomatic.filter((event) => !isChinaDiplomaticEvent(event)), otherRefs);

  return new Set([...chinaRefs].filter((sourceId) => !otherRefs.has(sourceId)));
}

export async function disableChinaArchive({ rootDir = DEFAULT_ROOT } = {}) {
  const paths = pathsFor(rootDir);
  const hasPublicLeaders = await exists(paths.publicLeaders);
  const hasPublicEvents = await exists(paths.publicEvents);
  const hasArchiveLeaders = await exists(paths.archiveLeaders);
  const hasArchiveEvents = await exists(paths.archiveEvents);

  if (!hasArchiveLeaders && !hasPublicLeaders) throw new Error('No local China leaders archive was found.');
  if (!hasArchiveEvents && !hasPublicEvents) throw new Error('No local China events archive was found.');

  await mkdir(paths.archiveRoot, { recursive: true });
  if (hasPublicLeaders) await writeFile(paths.archiveLeaders, await readFile(paths.publicLeaders));
  if (hasPublicEvents) await writeFile(paths.archiveEvents, await readFile(paths.publicEvents));

  const publicDiplomatic = await readJson(paths.publicDiplomatic);
  const publicSources = await readJson(paths.publicSources);
  const extractedDiplomatic = publicDiplomatic.filter(isChinaDiplomaticEvent);
  if (extractedDiplomatic.length > 0) await writeJson(paths.archiveDiplomatic, extractedDiplomatic);
  const archivedDiplomatic = await exists(paths.archiveDiplomatic) ? await readJson(paths.archiveDiplomatic) : [];
  if (!(await exists(paths.archiveDiplomatic))) await writeJson(paths.archiveDiplomatic, archivedDiplomatic);

  const chinaLeaders = await readJson(paths.archiveLeaders);
  const chinaEvents = await readJson(paths.archiveEvents);
  const chinaOnlySourceIds = await identifyChinaOnlySourceIds(
    paths,
    publicDiplomatic,
    chinaLeaders,
    chinaEvents,
    archivedDiplomatic
  );
  const existingArchiveSources = await exists(paths.archiveSources) ? await readJson(paths.archiveSources) : [];
  const archivedSourcesById = new Map(existingArchiveSources.map((source) => [source.id, source]));
  for (const source of publicSources) {
    if (chinaOnlySourceIds.has(source.id)) archivedSourcesById.set(source.id, source);
  }
  const archivedSources = [...archivedSourcesById.values()];
  if (archivedSources.length > 0 || !(await exists(paths.archiveSources))) {
    await writeJson(paths.archiveSources, archivedSources);
  }

  const removedSourceIds = new Set(archivedSources.map((source) => source.id));
  await writeJson(paths.publicDiplomatic, publicDiplomatic.filter((event) => !isChinaDiplomaticEvent(event)));
  await writeJson(paths.publicSources, publicSources.filter((source) => !removedSourceIds.has(source.id)));
  await rm(paths.publicLeaders, { force: true });
  await rm(paths.publicEvents, { force: true });

  const countries = await readJson(paths.publicCountries);
  const china = countries.find((country) => country.id === CHINA_ID);
  if (!china) throw new Error('China is missing from public/data/countries.json.');
  china.status = 'pending';
  china.availability = 'unavailable';
  await writeJson(paths.publicCountries, countries);

  return {
    mode: 'disabled',
    archivedLeaders: chinaLeaders.length,
    archivedEvents: chinaEvents.length,
    archivedDiplomaticEvents: archivedDiplomatic.length,
    archivedSources: archivedSources.length,
    publicArchiveFilesRemoved: true,
    countryStatus: china.status,
    availability: china.availability
  };
}

const mergeById = (existing, archived) => {
  const merged = new Map(existing.map((item) => [item.id, item]));
  for (const item of archived) {
    if (!merged.has(item.id)) merged.set(item.id, item);
  }
  return [...merged.values()];
};

export async function enableChinaArchive({ rootDir = DEFAULT_ROOT } = {}) {
  const paths = pathsFor(rootDir);
  const archiveFiles = [paths.archiveLeaders, paths.archiveEvents, paths.archiveDiplomatic, paths.archiveSources];
  for (const path of archiveFiles) {
    if (!(await exists(path))) throw new Error(`Missing local China archive file: ${path}`);
  }

  const [chinaLeaders, chinaEvents, chinaDiplomatic, chinaSources] = await Promise.all(archiveFiles.map(readJson));
  const publicDiplomatic = await readJson(paths.publicDiplomatic);
  const publicSources = await readJson(paths.publicSources);

  await mkdir(dirname(paths.publicLeaders), { recursive: true });
  await mkdir(dirname(paths.publicEvents), { recursive: true });
  await writeFile(paths.publicLeaders, await readFile(paths.archiveLeaders));
  await writeFile(paths.publicEvents, await readFile(paths.archiveEvents));
  await writeJson(paths.publicDiplomatic, mergeById(publicDiplomatic, chinaDiplomatic));
  await writeJson(paths.publicSources, mergeById(publicSources, chinaSources));

  const countries = await readJson(paths.publicCountries);
  const china = countries.find((country) => country.id === CHINA_ID);
  if (!china) throw new Error('China is missing from public/data/countries.json.');
  china.status = 'active';
  delete china.availability;
  await writeJson(paths.publicCountries, countries);

  return {
    mode: 'enabled',
    restoredLeaders: chinaLeaders.length,
    restoredEvents: chinaEvents.length,
    restoredDiplomaticEvents: chinaDiplomatic.length,
    restoredSources: chinaSources.length,
    countryStatus: china.status,
    availability: null
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const command = process.argv[2] ?? 'status';
  if (!['status', 'disable', 'enable'].includes(command)) {
    console.error('Usage: node scripts/china-archive.mjs <status|disable|enable>');
    process.exitCode = 1;
  } else {
    const result = command === 'enable'
      ? await enableChinaArchive()
      : command === 'disable'
        ? await disableChinaArchive()
        : await getChinaArchiveStatus();
    console.log(JSON.stringify(result, null, 2));
  }
}
