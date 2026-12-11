import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHttpServer } from './http-app.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';

createHttpServer({ rootDir: projectRoot }).listen(port, host, () => {
  console.log(`Voice Trace: http://${host}:${port}`);
});
