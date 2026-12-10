import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAirService } from '../server/air-service.js';
import { createCnemcSource } from '../server/cnemc-source.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.resolve(scriptDir, '../public/data/fog.json');

async function readExisting() {
  try {
    return JSON.parse(await readFile(outputPath, 'utf8'));
  } catch {
    return null;
  }
}

const existing = await readExisting();
const service = createAirService({
  source: createCnemcSource(),
  ttlMs: 0,
  log: (message) => console.warn(message)
});
const data = await service.getFogData();

if (data.mode === 'demo' && existing && ['live', 'stale'].includes(existing.mode)) {
  console.warn('Live refresh unavailable; preserving the last successful public snapshot.');
  process.exit(0);
}

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`);
console.log(JSON.stringify({
  mode: data.mode,
  meanPm25: data.meanPm25,
  meanAqi: data.meanAqi,
  cityCoverage: data.cityCoverage,
  stationCount: data.stationCount,
  observedAt: data.observedAt
}, null, 2));
