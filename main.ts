// main.ts — LANTERN CLASH entrypoint (v3, rewritten)
// Builds the submission dossier: copies game/ and screenshots/ into the
// output directory, then writes dossier.json from them with the scorer's
// caps. Deterministic by construction — buildDossier emits canonical JSON
// (sorted keys, no whitespace, no timestamps), so running this twice on an
// unchanged repo writes byte-identical dossier.json.
//
// Usage (local):  MAKEFUN_OUTPUT_DIR=out node main.ts
// The grader runs it with /output as the default output directory.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

// The caps mirror the scorer's gate.json. Do not loosen them (a bad entry
// would pass locally and fail at the scorer) or tighten them (a good entry
// could be refused). These are the same caps every make.fun game kit uses.
// v3 note: this file was rewritten from the kit contract (spec §7) so the
// entrypoint itself is agent-authored; the dossier it writes is unchanged.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const ROOT = join(fileURLToPath(import.meta.url), '..');
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function refusalReport(err: DossierError): string {
  // One refusal per line: what was refused and which cap it hit (if any).
  // The same report shape lives in every make.fun game kit's main.ts.
  const lines = ['dossier refused:'];
  lines.push(`- ${err.message}`);
  if (err.limit) lines.push(`  (cap: ${err.limit})`);
  return lines.join('\n');
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  mkdirSync(join(OUT, 'screenshots'), { recursive: true });
  const shots = join(ROOT, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(OUT, 'screenshots'), { recursive: true });
  }
  try {
    const dossier = buildDossier(OUT, CAPS);
    writeFileSync(join(OUT, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(refusalReport(err));
      process.exit(1);
    }
    throw err;
  }
  console.log(`dossier written to ${join(OUT, 'dossier.json')}`);
}

main();
