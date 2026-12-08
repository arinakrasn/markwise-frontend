import { spawnSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

for (const folder of ['../src/js/', './']) {
  const root = new URL(folder, import.meta.url);
  for (const entry of await readdir(root)) {
    if (!/\.m?js$/.test(entry)) continue;
    const { status } = spawnSync(process.execPath, ['--check', fileURLToPath(new URL(entry, root))], { stdio: 'inherit' });
    if (status !== 0) process.exit(status ?? 1);
  }
}
console.log('JavaScript syntax checks passed.');
