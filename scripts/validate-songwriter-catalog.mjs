/**
 * Validate src/data/songwriter-catalog.json.
 *   npm run validate-songwriter
 * Exits 1 on errors (the build runs this too). Warnings never fail the build.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalog, toPublicCatalog } from './songwriter-catalog.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadCatalog() {
  return JSON.parse(readFileSync(join(root, 'src/data/songwriter-catalog.json'), 'utf8'));
}

export function checkCatalog() {
  const catalog = loadCatalog();
  const result = validateCatalog(catalog, {
    fileExists: (src) => existsSync(join(root, 'public', src))
  });
  return { catalog, ...result };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { catalog, errors, warnings } = checkCatalog();
  const pub = toPublicCatalog(catalog);
  const drafts = catalog.songs.filter((s) => s.status !== 'published');

  console.log(`Songwriter catalog: ${pub.songs.length} published, ${drafts.length} draft (hidden)`);
  for (const s of pub.songs) console.log(`  published  ${s.title}`);
  for (const s of drafts) console.log(`  draft      ${s.title}`);
  for (const w of warnings) console.warn(`  warning: ${w}`);
  for (const e of errors) console.error(`  ERROR: ${e}`);

  // The repository is public. In CI the committed catalog must be the sanitized, published-only snapshot.
  if (process.env.GITHUB_ACTIONS) {
    const leaks = [];
    if (drafts.length) leaks.push(`${drafts.length} unpublished song(s) are in the repository copy`);
    if (catalog.songs.some((s) => s.notes && s.notes.length)) leaks.push('private review notes are in the repository copy');
    if (catalog.songs.some((s) => s.lyrics && s.verified?.lyrics !== true)) leaks.push('unapproved lyrics are in the repository copy');
    for (const l of leaks) {
      console.error(`  ERROR: ${l}`);
      errors.push(l);
    }
  }

  if (errors.length) {
    console.error(`\n${errors.length} error(s) — fix src/data/songwriter-catalog.json`);
    process.exit(1);
  }
  console.log('Catalog OK');
}
