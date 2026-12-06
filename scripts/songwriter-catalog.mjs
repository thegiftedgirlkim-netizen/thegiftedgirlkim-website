/**
 * Songwriter Portfolio — catalog rules (shared by the build and the validator).
 *
 *  - validateCatalog(): returns { errors, warnings } for src/data/songwriter-catalog.json
 *  - toPublicCatalog(): the ONLY shape that is ever shipped to visitors.
 *      * draft songs are removed
 *      * internal fields (`notes`, `_readme`, `genreSource`, `ascapStatus`, `verified`, `audio.approvedBy`…) are removed
 *      * credits / ASCAP Work ID / ISRC / lyrics / full-length audio are kept only when verified === true
 *      * the Spotify embed URL is derived from the Spotify track URL if not supplied
 *
 * Safety rails enforced here (build fails on a violation):
 *      * full-length audio may only point at the approved public media host (AUDIO_HOSTS) and audio path
 *      * no signed / private storage URLs anywhere in a song entry
 *      * private songs (listed in the git-ignored songwriter-staging/private-titles.txt) can never be listed
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SPOTIFY_URL_RE = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist)\/([A-Za-z0-9]+)(?:\?[^\s]*)?$/;
const SPOTIFY_EMBED_RE = /^https:\/\/open\.spotify\.com\/embed\/(track|album|playlist)\/([A-Za-z0-9]+)(?:\?[^\s]*)?$/;
const APPLE_HOSTS = ['music.apple.com', 'itunes.apple.com'];
const YOUTUBE_HOSTS = ['www.youtube.com', 'youtube.com', 'music.youtube.com', 'm.youtube.com', 'youtu.be'];
const VERIFY_KEYS = ['credits', 'ascapWorkId', 'isrc', 'lyrics', 'audio', 'aiDisclosure'];
export const CONTRIBUTION_ROLES = ['Lyrics & music', 'Lyrics', 'Music', 'Arrangement', 'Other'];
export const AI_STATUSES = ['unreviewed', 'ai-assisted', 'human-only', 'mixed'];

/** Approved public, on-demand streaming location for full-length audio (MOOD 411 Music R2 bucket). */
export const AUDIO_HOSTS = ['media.thegiftedgirlkim.com'];
export const AUDIO_PATH_PREFIX = '/mood411/v1/audio/';
const AUDIO_FORMATS = ['mp3', 'm4a', 'aac', 'ogg', 'wav'];

// Titles of private songs that must never be listed. The list is kept OUT of this public repository:
// one case-insensitive regular expression per line in songwriter-staging/private-titles.txt (git-ignored).
function loadPrivateTitlePatterns() {
  try {
    const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'songwriter-staging', 'private-titles.txt');
    const lines = readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    return lines.length ? new RegExp(lines.join('|'), 'i') : null;
  } catch {
    return null; // not present (for example in CI): only the published catalog exists there anyway
  }
}
const PRIVATE_SONG_RE = loadPrivateTitlePatterns();
const PRIVATE_URL_RE = /X-Amz-|[?&](?:token|sig|signature|key)=|r2\.cloudflarestorage\.com|\.r2\.dev|(?<![A-Za-z0-9])[A-Za-z]:[\\/]|file:\/\/|\/\.env/i;

const present = (v) => v !== null && v !== undefined && String(v).trim() !== '';

function hostOf(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

function isApprovedAudioUrl(url) {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      AUDIO_HOSTS.includes(u.hostname.toLowerCase()) &&
      u.pathname.startsWith(AUDIO_PATH_PREFIX) &&
      !u.search &&
      !u.hash &&
      !u.username
    );
  } catch {
    return false;
  }
}

function* stringsIn(value) {
  if (typeof value === 'string') yield value;
  else if (Array.isArray(value)) for (const v of value) yield* stringsIn(v);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) yield* stringsIn(v);
}

export function deriveSpotifyEmbed(song) {
  if (present(song.spotifyEmbedUrl)) return song.spotifyEmbedUrl.trim();
  const m = present(song.spotifyUrl) ? String(song.spotifyUrl).trim().match(SPOTIFY_URL_RE) : null;
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}` : null;
}

export function validateCatalog(catalog, { fileExists = () => true } = {}) {
  const errors = [];
  const warnings = [];
  const genreIds = new Set((catalog.genres || []).map((g) => g.id));
  const seen = new Set();

  if (!catalog.profile?.contactEmail) errors.push('profile.contactEmail is required');
  if (!Array.isArray(catalog.genres) || catalog.genres.length === 0) errors.push('genres[] is required');
  if (!Array.isArray(catalog.songs)) errors.push('songs[] is required');

  for (const song of catalog.songs || []) {
    const where = `song "${song.id || song.title || '?'}"`;
    const err = (msg) => errors.push(`${where}: ${msg}`);
    const warn = (msg) => warnings.push(`${where}: ${msg}`);

    if (!ID_RE.test(song.id || '')) err('id must be lowercase-kebab-case');
    if (seen.has(song.id)) err('duplicate id');
    seen.add(song.id);
    if (!present(song.title)) err('title is required');
    if (!['published', 'draft'].includes(song.status)) err('status must be "published" or "draft"');
    if (song.genre !== null && song.genre !== undefined && !genreIds.has(song.genre)) {
      err(`genre "${song.genre}" is not defined in genres[]`);
    }
    for (const g of song.alsoGenres || []) {
      if (!genreIds.has(g)) err(`alsoGenres "${g}" is not defined in genres[]`);
      if (g === song.genre) warn(`alsoGenres repeats the main genre "${g}"`);
    }

    // Private songs can never be catalogued, and no entry may carry a signed/private storage URL.
    for (const field of [song.id, song.title, song.registeredTitle, song.audio?.src, song.artwork?.src]) {
      if (PRIVATE_SONG_RE && present(field) && PRIVATE_SONG_RE.test(field)) err('this matches a private song title — it must not be in the public catalog');
    }
    for (const text of stringsIn({ ...song, lyrics: undefined, notes: undefined })) {
      if (PRIVATE_URL_RE.test(text)) err(`contains a private/signed storage URL or local path: ${text.slice(0, 60)}`);
    }

    // Link formats are checked for every song so a typo is caught before publishing.
    if (present(song.spotifyUrl) && !SPOTIFY_URL_RE.test(song.spotifyUrl)) {
      err('spotifyUrl must look like https://open.spotify.com/track/<id>');
    }
    if (present(song.spotifyEmbedUrl) && !SPOTIFY_EMBED_RE.test(song.spotifyEmbedUrl)) {
      err('spotifyEmbedUrl must look like https://open.spotify.com/embed/track/<id>');
    }
    if (present(song.spotifyUrl) && present(song.spotifyEmbedUrl)) {
      const a = String(song.spotifyUrl).match(SPOTIFY_URL_RE);
      const b = String(song.spotifyEmbedUrl).match(SPOTIFY_EMBED_RE);
      if (a && b && (a[1] !== b[1] || a[2] !== b[2])) err('spotifyUrl and spotifyEmbedUrl point to different Spotify items');
    }
    if (present(song.appleMusicUrl) && !APPLE_HOSTS.includes(hostOf(song.appleMusicUrl))) {
      err('appleMusicUrl must be an https Apple Music link');
    }
    if (present(song.youtubeUrl) && !YOUTUBE_HOSTS.includes(hostOf(song.youtubeUrl))) {
      err('youtubeUrl must be an https YouTube link');
    }
    for (const link of song.otherLinks || []) {
      if (!present(link.label)) err('otherLinks[] entries need a label');
      if (!hostOf(link.url || '')) err(`otherLinks "${link.label}" must be an https URL`);
    }
    if (song.audio) {
      if (!isApprovedAudioUrl(song.audio.src || '')) {
        err(`audio.src must be https://${AUDIO_HOSTS[0]}${AUDIO_PATH_PREFIX}… (approved public audio only, no query string)`);
      }
      if (present(song.audio.format) && !AUDIO_FORMATS.includes(song.audio.format)) err(`audio.format must be one of ${AUDIO_FORMATS.join(', ')}`);
      if (song.audio.durationSec !== undefined && song.audio.durationSec !== null && !(song.audio.durationSec > 0)) err('audio.durationSec must be a positive number');
      if (song.verified?.audio === true && !present(song.audio.approvedBy)) warn('audio is verified but audio.approvedBy is empty');
    }
    if (song.artwork) {
      const src = song.artwork.src || '';
      if (!present(src)) err('artwork.src is required when artwork is set');
      else if (src.startsWith('/') && !fileExists(src)) err(`artwork file not found in public/: ${src}`);
      else if (!src.startsWith('/') && !hostOf(src)) err('artwork.src must be a /local/path or an https URL');
      if (!present(song.artwork.alt)) warn('artwork.alt (description) is missing');
    }
    if (present(song.ascapWorkId) && !/^\d+$/.test(String(song.ascapWorkId).trim())) {
      err('ascapWorkId must be digits only');
    }
    if (present(song.isrc) && !/^[A-Z]{2}[A-Z0-9]{3}\d{7}$/.test(String(song.isrc).replace(/-/g, '').trim().toUpperCase())) {
      err('isrc must be 12 characters (e.g. USXXX2600001)');
    }

    const v = song.verified || {};
    for (const key of VERIFY_KEYS) {
      const value = key === 'credits' ? song.credits?.songwriters?.length : key === 'audio' ? song.audio?.src : key === 'aiDisclosure' ? song.aiDisclosure?.statement : song[key];
      if (key === 'lyrics' && present(value) && v.lyrics !== true) {
        err('lyrics text is present but not approved (verified.lyrics is not true): unapproved lyrics must stay out of the catalog file (keep them in songwriter-staging/, see docs/ADD_SONG.md)');
      } else if (present(value) && v[key] !== true) {
        warn(`${key} is filled in but verified.${key} is not true — it will stay hidden from the public page`);
      }
      if (!present(value) && v[key] === true) warn(`verified.${key} is true but there is no value`);
    }

    for (const c of song.credits?.contributions || []) {
      if (!present(c.name)) err('credits.contributions[] entries need a name');
      if (present(c.role) && !CONTRIBUTION_ROLES.includes(c.role)) err(`contribution role must be one of: ${CONTRIBUTION_ROLES.join(', ')}`);
      if (c.share !== null && c.share !== undefined && !(Number(c.share) >= 0 && Number(c.share) <= 100)) err('contribution share must be a number from 0 to 100');
    }
    const shares = (song.credits?.contributions || []).map((c) => c.share).filter((s) => s !== null && s !== undefined && s !== '');
    if (shares.length && Math.round(shares.reduce((a, b) => a + Number(b), 0) * 100) / 100 !== 100) warn('contribution shares do not add up to 100');
    if (song.aiDisclosure) {
      if (!AI_STATUSES.includes(song.aiDisclosure.status)) err(`aiDisclosure.status must be one of: ${AI_STATUSES.join(', ')}`);
      if (song.verified?.aiDisclosure === true && (song.aiDisclosure.status === 'unreviewed' || !present(song.aiDisclosure.statement))) err('aiDisclosure cannot be verified while unreviewed or without a statement');
    }

    if (song.status === 'published') {
      if (!song.genre) err('published songs need a genre');
      const hasAudio = song.audio && song.verified?.audio === true;
      if (!hasAudio && !present(deriveSpotifyEmbed(song)) && !present(song.appleMusicUrl) && !present(song.youtubeUrl) && !(song.otherLinks || []).length) {
        warn('published with no approved listening option: the card shows details and the inquiry button only (streaming is authorized separately in MOOD 411 Music)');
      }
      if (!song.artwork) warn('published without artwork (a neutral placeholder tile is shown)');
    }
  }

  return { errors, warnings };
}

export function toPublicCatalog(catalog, { includeDrafts = false } = {}) {
  const genres = catalog.genres.map(({ id, label, short, showWhenEmpty }) => ({ id, label, short: short || label, showWhenEmpty: showWhenEmpty !== false }));
  const genreIds = new Set(genres.map((g) => g.id));
  const songs = (catalog.songs || [])
    .filter((s) => includeDrafts || s.status === 'published')
    .map((s) => {
      const v = s.verified || {};
      const songwriters = v.credits === true ? (s.credits?.songwriters || []).filter(present) : [];
      const audio =
        v.audio === true && s.audio && isApprovedAudioUrl(s.audio.src)
          ? { src: s.audio.src, format: s.audio.format || null, durationSec: s.audio.durationSec || null }
          : null;
      return {
        id: s.id,
        status: s.status,
        featured: Boolean(s.featured),
        order: Number.isFinite(s.order) ? s.order : 999,
        title: s.title,
        registeredTitle: present(s.registeredTitle) && s.registeredTitle !== s.title ? s.registeredTitle : null,
        genre: s.genre || null,
        alsoGenres: (s.alsoGenres || []).filter((g) => genreIds.has(g) && g !== s.genre),
        recordingArtist: present(s.recordingArtist) ? s.recordingArtist : null,
        artwork: s.artwork || null,
        spotifyUrl: present(s.spotifyUrl) ? s.spotifyUrl : null,
        spotifyEmbedUrl: deriveSpotifyEmbed(s),
        appleMusicUrl: present(s.appleMusicUrl) ? s.appleMusicUrl : null,
        youtubeUrl: present(s.youtubeUrl) ? s.youtubeUrl : null,
        otherLinks: (s.otherLinks || []).filter((l) => present(l.label) && present(l.url)),
        audio,
        songwriters,
        aiDisclosure: v.aiDisclosure === true && present(s.aiDisclosure?.statement) && s.aiDisclosure.status !== 'unreviewed' ? s.aiDisclosure.statement.trim() : null,
        ascapWorkId: v.ascapWorkId === true && present(s.ascapWorkId) ? String(s.ascapWorkId).trim() : null,
        isrc: v.isrc === true && present(s.isrc) ? String(s.isrc).trim() : null,
        lyrics: v.lyrics === true && present(s.lyrics) ? s.lyrics : null
      };
    });
  // Whitelist: internal profile values (such as the working catalog size) never reach visitors.
  const p = catalog.profile || {};
  const profile = {};
  for (const key of ['songwriter', 'recordingArtist', 'label', 'publisher', 'business', 'contactEmail', 'catalogLabel', 'catalogIntro']) {
    if (present(p[key])) profile[key] = p[key];
  }
  return { profile, genres, songs };
}
