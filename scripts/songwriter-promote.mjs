#!/usr/bin/env node
/**
 * Promote locally staged material for ONE song into the public catalog, after Kim has approved it.
 *
 *   npm run songwriter:promote -- <song-id> [--artwork] [--lyrics] [--project=<ss_id>]
 *
 *   --artwork   copies songwriter-staging/artwork/<id>.jpg -> public/assets/songwriter/artwork/<id>.jpg
 *               and fills in the song's artwork block
 *   --lyrics    copies the staged lyrics into the song and sets verified.lyrics = true
 *               (songs with several same-title studio projects need --project=<id> to pick one)
 *
 * It never changes `status`, audio, Spotify links or identifiers: edit those in
 * src/data/songwriter-catalog.json yourself, then run `npm run validate-songwriter`.
 * songwriter-staging/ is git-ignored and is never part of the public build.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = join(root, 'src/data/songwriter-catalog.json');
const stagingDir = join(root, 'songwriter-staging');

const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith('--'));
const flag = (name) => args.includes(`--${name}`);
const project = args.find((a) => a.startsWith('--project='))?.split('=')[1];

function fail(msg) {
  console.error(`songwriter-promote: ${msg}`);
  process.exit(1);
}

if (!id || (!flag('artwork') && !flag('lyrics'))) {
  fail('usage: npm run songwriter:promote -- <song-id> [--artwork] [--lyrics] [--project=<ss_id>]');
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'));
const song = catalog.songs.find((s) => s.id === id);
if (!song) fail(`no song with id "${id}" in the catalog`);
const map = existsSync(join(stagingDir, 'recovery-map.json')) ? JSON.parse(readFileSync(join(stagingDir, 'recovery-map.json'), 'utf8')) : {};
const staged = map[id] || {};

if (flag('artwork')) {
  const from = join(stagingDir, 'artwork', `${id}.jpg`);
  if (!existsSync(from)) fail(`no staged artwork for "${id}" (looked for songwriter-staging/artwork/${id}.jpg)`);
  const dir = join(root, 'public/assets/songwriter/artwork');
  mkdirSync(dir, { recursive: true });
  copyFileSync(from, join(dir, `${id}.jpg`));
  song.artwork = { src: `/assets/songwriter/artwork/${id}.jpg`, alt: `Album artwork for ${song.title} by ${song.recordingArtist || 'MOOD 411'}`, width: 800, height: 800 };
  console.log(`artwork copied for "${id}"`);
}

if (flag('lyrics')) {
  let text = staged.lyricsText;
  if (!text && staged.lyricsTextByProject) {
    if (!project) fail(`"${id}" has several studio projects: choose one with --project=<id> (${Object.keys(staged.lyricsTextByProject).join(', ')})`);
    text = staged.lyricsTextByProject[project];
  }
  if (!text) fail(`no staged lyrics for "${id}"`);
  song.lyrics = text;
  song.verified = { ...(song.verified || {}), lyrics: true };
  console.log(`lyrics added for "${id}" (verified.lyrics = true — you are confirming they match the recording)`);
}

writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n');
console.log('catalog updated. Next: review the song in src/data/songwriter-catalog.json, then `npm run validate-songwriter`.');
