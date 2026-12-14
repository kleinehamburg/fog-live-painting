import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCountries, validateSources, validateZodiac } from '../public/core/validation.js';
import { isChinaDiplomaticEvent, pathsFor } from './china-archive.mjs';

const root = resolve(fileURLToPath(new URL('../public/data/', import.meta.url)));
const read = async (name) => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const exists = async (path) => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

const paths = pathsFor();
const [countries, zodiac, sources, diplomatic] = await Promise.all([
  read('countries.json'),
  read('zodiac.json'),
  read('sources.json'),
  read('diplomatic.json')
]);
const china = countries.find((country) => country.id === 'chn');
const chinaDiplomatic = diplomatic.filter(isChinaDiplomaticEvent);
const chinaFilesPresent = (await exists(paths.publicLeaders)) || (await exists(paths.publicEvents));
const chinaStateValid = china?.status === 'pending'
  ? china.availability === 'unavailable' && !chinaFilesPresent && chinaDiplomatic.length === 0
  : china?.status === 'active' && await exists(paths.publicLeaders) && await exists(paths.publicEvents);

const privateSourcesValid = await exists(paths.archiveSources)
  ? validateSources(JSON.parse(await readFile(paths.archiveSources, 'utf8')))
  : true;

if (!validateCountries(countries) || !validateZodiac(zodiac) || !validateSources(sources) || !chinaStateValid || !privateSourcesValid) {
  console.error('Invalid data contract');
  process.exit(1);
}
console.log('Data contracts valid');
