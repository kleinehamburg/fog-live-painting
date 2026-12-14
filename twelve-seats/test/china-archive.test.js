import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  disableChinaArchive,
  enableChinaArchive,
  getChinaArchiveStatus
} from '../scripts/china-archive.mjs';

const exists = async (path) => {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
};

const writeJson = async (path, value) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
};

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));

async function createFixture() {
  const root = await mkdtemp(join(tmpdir(), 'twelve-seats-china-archive-'));
  await writeJson(join(root, 'public/data/countries.json'), [
    { id: 'usa', name: 'United States', iso3: 'USA', status: 'active' },
    { id: 'chn', name: 'China', iso3: 'CHN', status: 'active' }
  ]);
  await writeJson(join(root, 'public/data/leaders/china.json'), [
    { id: 'cn-one', sourceIds: ['source-cn'] }
  ]);
  await writeJson(join(root, 'public/data/events/china.json'), [
    { id: 'cn-event', sourceIds: ['source-cn'] }
  ]);
  await writeJson(join(root, 'public/data/diplomatic.json'), [
    { id: 'dip-usa-chn', countryA: 'usa', countryB: 'chn', sourceIds: ['source-cn'] },
    { id: 'dip-usa-gbr', countryA: 'usa', countryB: 'gbr', sourceIds: ['source-us'] }
  ]);
  await writeJson(join(root, 'public/data/sources.json'), [
    { id: 'source-cn', title: 'China source' },
    { id: 'source-us', title: 'United States source' }
  ]);
  return root;
}

test('disabling China archives a complete local copy and removes every public fragment', async (t) => {
  const root = await createFixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  await disableChinaArchive({ rootDir: root });

  assert.equal(await exists(join(root, 'public/data/leaders/china.json')), false);
  assert.equal(await exists(join(root, 'public/data/events/china.json')), false);
  assert.equal((await readJson(join(root, 'public/data/diplomatic.json'))).length, 1);
  assert.equal((await readJson(join(root, 'public/data/sources.json'))).length, 1);
  assert.deepEqual(await readJson(join(root, 'private/china-archive/leaders.json')), [
    { id: 'cn-one', sourceIds: ['source-cn'] }
  ]);
  assert.deepEqual(await readJson(join(root, 'private/china-archive/events.json')), [
    { id: 'cn-event', sourceIds: ['source-cn'] }
  ]);
  assert.deepEqual(await readJson(join(root, 'private/china-archive/diplomatic.json')), [
    { id: 'dip-usa-chn', countryA: 'usa', countryB: 'chn', sourceIds: ['source-cn'] }
  ]);
  assert.deepEqual(await readJson(join(root, 'private/china-archive/sources.json')), [
    { id: 'source-cn', title: 'China source' }
  ]);

  const countries = await readJson(join(root, 'public/data/countries.json'));
  const china = countries.find((country) => country.id === 'chn');
  assert.equal(china.status, 'pending');
  assert.equal(china.availability, 'unavailable');

  const status = await getChinaArchiveStatus({ rootDir: root });
  assert.equal(status.archivePresent, true);
  assert.equal(status.publicDataPresent, false);
  assert.equal(status.countryStatus, 'pending');
});

test('the China archive toggle is idempotent and can restore the full public archive', async (t) => {
  const root = await createFixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  await disableChinaArchive({ rootDir: root });
  await disableChinaArchive({ rootDir: root });
  assert.equal((await readJson(join(root, 'public/data/diplomatic.json'))).length, 1);
  assert.equal((await readJson(join(root, 'private/china-archive/diplomatic.json'))).length, 1);

  await enableChinaArchive({ rootDir: root });
  assert.equal((await readJson(join(root, 'public/data/leaders/china.json'))).length, 1);
  assert.equal((await readJson(join(root, 'public/data/events/china.json'))).length, 1);
  assert.equal((await readJson(join(root, 'public/data/diplomatic.json'))).length, 2);
  assert.equal((await readJson(join(root, 'public/data/sources.json'))).length, 2);

  const countries = await readJson(join(root, 'public/data/countries.json'));
  const china = countries.find((country) => country.id === 'chn');
  assert.equal(china.status, 'active');
  assert.equal(china.availability, undefined);
});
