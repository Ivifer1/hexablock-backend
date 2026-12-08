import { runSeedFitLevels } from './seed-fit-levels.command.js';

const exitCode = await runSeedFitLevels(process.env, {
  out: (line) => process.stdout.write(`${line}\n`),
  err: (line) => process.stderr.write(`${line}\n`),
});

process.exit(exitCode);
