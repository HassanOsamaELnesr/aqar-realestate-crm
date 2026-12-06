// Copies the shared contract (models, seed, domain rules) from the Angular app into api/src/shared.
// The copies are committed so the API builds standalone (e.g. in Docker) without web/.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const from = join(root, '..', 'web', 'src', 'app', 'core');
const to = join(root, 'src', 'shared');
const files = ['models.ts', 'seed.ts', 'domain.ts'];

if (!existsSync(from)) {
  console.error(`sync-shared: source folder not found: ${from}`);
  process.exit(1);
}
mkdirSync(to, { recursive: true });
for (const f of files) {
  copyFileSync(join(from, f), join(to, f));
  console.log(`sync-shared: ${f} -> src/shared/${f}`);
}
