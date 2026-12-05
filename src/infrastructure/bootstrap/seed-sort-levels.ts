import { existsSync } from 'node:fs';
import { runSeedSortLevels } from './seed-sort-levels.command.js';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const replaceExisting = process.argv.includes('--replace');

process.exitCode = await runSeedSortLevels(
  process.env,
  {
    out: (line) => console.log(line),
    err: (line) => console.error(line),
  },
  { replaceExisting },
);
