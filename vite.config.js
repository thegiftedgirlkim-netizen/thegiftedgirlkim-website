import { resolve, join } from 'node:path';
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { validateCatalog, toPublicCatalog } from './scripts/songwriter-catalog.mjs';

/**
 * Songwriter Portfolio: the browser only ever receives the public view of
 * src/data/songwriter-catalog.json (published songs, verified fields, no notes).
 * To preview draft songs locally: set SONGWRITER_PREVIEW_DRAFTS=1 when running the dev server.
 */
function songwriterCatalogPlugin() {
  const catalogPath = resolve(__dirname, 'src/data/songwriter-catalog.json');
  let isServe = false;
  return {
    name: 'songwriter-catalog-public-view',
    enforce: 'pre',
    configResolved(config) {
      isServe = config.command === 'serve';
    },
    buildStart() {
      const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
      const { errors, warnings } = validateCatalog(catalog, {
        fileExists: (src) => existsSync(join(__dirname, 'public', src))
      });
      warnings.forEach((w) => this.warn(`[songwriter] ${w}`));
      if (errors.length) this.error(`[songwriter] catalog errors:\n  - ${errors.join('\n  - ')}`);
    },
    transform(code, id) {
      if (id.split('?')[0].replace(/\\/g, '/') !== catalogPath.replace(/\\/g, '/')) return null;
      const includeDrafts = isServe && process.env.SONGWRITER_PREVIEW_DRAFTS === '1';
      return { code: JSON.stringify(toPublicCatalog(JSON.parse(code), { includeDrafts })), map: null };
    }
  };
}

const rootPages = [
  'index',
  'apps',
  'books',
  'records',
  'songwriter',
  'short-films',
  'shop',
  'about',
  'support',
  'privacy',
  'terms',
  'terms-of-use',
  'contact',
  'ggk-commercial-publisher',
  'ggk-commercial-publisher-privacy',
  'ggk-commercial-publisher-terms',
  'mappy-navigation-terms',
  'word-search-411-terms',
  'word-search-411-ai-disclosure',
  'word-search-411-licenses',
  'word-builder-411-terms',
  'word-builder-411-licenses',
  'word-builder-411-delete-account',
  '404'
];

function collectGeneratedPages(dir, prefix) {
  const fullDir = join(__dirname, dir);
  if (!existsSync(fullDir)) return [];
  return readdirSync(fullDir)
    .filter(name => name.endsWith('.html') && !name.startsWith('._'))
    .map(name => {
      const slug = name.replace('.html', '');
      return [`${prefix}-${slug}`, resolve(fullDir, name)];
    });
}

const pages = [
  ...rootPages.map(name => [name, resolve(__dirname, `${name}.html`)]),
  ...collectGeneratedPages('support', 'support'),
  ...collectGeneratedPages('privacy', 'privacy'),
  ...collectGeneratedPages('marketing', 'marketing'),
  ...collectGeneratedPages('community', 'community')
];

export default defineConfig({
  root: '.',
  publicDir: 'public',
  plugins: [songwriterCatalogPlugin()],
  server: {
    // The local Catalog Review tool and its unapproved material live here.
    // They must never be served by the dev server either.
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/songwriter-staging/**'] },
    watch: { ignored: ['**/songwriter-staging/**'] }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(pages)
    }
  }
});
