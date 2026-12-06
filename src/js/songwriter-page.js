import { mountShell } from './layout.js';
// Public view only: drafts, internal notes and unverified fields are removed at build time
// (see songwriterCatalogPlugin in vite.config.js).
import catalog from '../data/songwriter-catalog.json';

mountShell();

const { profile, genres } = catalog;
const songs = [...catalog.songs].sort((a, b) => a.order - b.order);
const genreById = new Map(genres.map((genre) => [genre.id, genre]));
const EMAIL = profile.contactEmail;

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

function inquiryHref(song) {
  const subject = song ? `Song Placement Inquiry: ${song.title}` : 'Song Placement Inquiry';
  const body = [
    'Hello GGK Records,',
    '',
    song ? `I am interested in the song "${song.title}".` : 'I am interested in placing a song from the catalog.',
    '',
    'Name:',
    'Company / role:',
    'Artist or project:',
    'Message:'
  ].join('\n');
  return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/* ---------- hero profile + general inquiry buttons ---------- */

function renderProfile() {
  const mount = document.querySelector('[data-sw-profile]');
  if (!mount) return;
  const rows = [
    ['Songwriter', profile.songwriter],
    ['Recording artist', profile.recordingArtist],
    ['Record label', profile.label],
    ['Publisher', profile.publisher],
    ['Business', profile.business],
    ['Catalog', profile.catalogLabel]
  ].filter(([, value]) => value);
  mount.innerHTML =
    rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('') +
    `<div><dt>Contact</dt><dd><a href="mailto:${esc(EMAIL)}">${esc(EMAIL)}</a></dd></div>`;
}

document.querySelectorAll('[data-sw-inquiry="general"]').forEach((link) => {
  link.setAttribute('href', inquiryHref(null));
});

/* ---------- song card ---------- */

function renderArtwork(song) {
  const art = song.artwork;
  const src = art && (art.src.startsWith('/') ? art.src : safeUrl(art.src));
  if (!src) {
    return `
      <div class="sw-card__art sw-card__art--placeholder" role="img" aria-label="Artwork not yet added for ${esc(song.title)}">
        <span>${esc(profile.label)}</span>
        <strong>${esc(song.title)}</strong>
      </div>`;
  }
  const size = art.width && art.height ? ` width="${Number(art.width)}" height="${Number(art.height)}"` : '';
  return `
    <div class="sw-card__art">
      <img src="${esc(src)}" alt="${esc(art.alt || `${song.title} cover artwork`)}"${size} loading="lazy">
    </div>`;
}

function renderPlayer(song) {
  const embed = song.spotifyEmbedUrl && safeUrl(song.spotifyEmbedUrl);
  if (!embed) return '';
  return `
    <div class="sw-player">
      <iframe
        title="Spotify player: ${esc(song.title)}"
        src="${esc(embed)}"
        width="100%" height="152" frameborder="0" loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>
    </div>`;
}

function formatDuration(totalSeconds) {
  const sec = Math.round(Number(totalSeconds));
  if (!Number.isFinite(sec) || sec <= 0) return '';
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

/**
 * Full-length listening from an approved public audio URL.
 * preload="none": nothing is downloaded until the visitor presses play. No autoplay.
 */
function renderAudio(song) {
  const src = song.audio && safeUrl(song.audio.src);
  if (!src) return '';
  const length = formatDuration(song.audio.durationSec);
  return `
    <div class="sw-audio">
      <p class="sw-audio__label">Full-length listening${length ? ` <span>${esc(length)}</span>` : ''}</p>
      <audio controls preload="none" controlsList="nodownload" src="${esc(src)}" aria-label="Play ${esc(song.title)} by ${esc(song.recordingArtist || profile.recordingArtist)}"></audio>
      <p class="sw-audio__error" role="status" hidden>This recording could not be loaded right now. Please try again later.</p>
    </div>`;
}

function renderLinks(song) {
  const links = [
    ['Spotify', song.spotifyUrl],
    ['Apple Music', song.appleMusicUrl],
    ['YouTube', song.youtubeUrl],
    ...song.otherLinks.map((link) => [link.label, link.url])
  ]
    .map(([label, url]) => [label, url && safeUrl(url)])
    .filter(([, url]) => url);
  if (!links.length) return '';
  return `
    <ul class="sw-links" aria-label="Listen to ${esc(song.title)} elsewhere">
      ${links
        .map(([label, url]) => `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></li>`)
        .join('')}
    </ul>`;
}

function renderDetails(song) {
  const rows = [];
  if (song.songwriters.length) rows.push([song.songwriters.length > 1 ? 'Songwriters' : 'Songwriter', song.songwriters.join(', ')]);
  if (song.recordingArtist) rows.push(['Recording artist', song.recordingArtist]);
  rows.push(['Record label', profile.label]);
  if (song.aiDisclosure) rows.push(['Production', song.aiDisclosure]);
  if (song.ascapWorkId) rows.push(['ASCAP Work ID', song.ascapWorkId]);
  if (song.isrc) rows.push(['ISRC', song.isrc]);
  return `<dl class="sw-details">${rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

function renderLyrics(song) {
  if (!song.lyrics) return '';
  return `
    <details class="sw-lyrics">
      <summary>Lyrics</summary>
      <div class="sw-lyrics__text">${esc(song.lyrics)}</div>
    </details>`;
}

function renderCard(song, { featured = false } = {}) {
  const genre = genreById.get(song.genre);
  return `
    <article class="sw-card${featured ? ' sw-card--featured' : ''}" id="song-${esc(song.id)}">
      ${renderArtwork(song)}
      <div class="sw-card__body">
        <p class="sw-card__genre">${esc(genre ? genre.label : '')}</p>
        <h3>${esc(song.title)}</h3>
        ${song.recordingArtist ? `<p class="sw-card__artist">Recorded by ${esc(song.recordingArtist)}</p>` : ''}
        ${renderPlayer(song)}
        ${renderAudio(song)}
        ${renderLinks(song)}
        ${renderDetails(song)}
        ${renderLyrics(song)}
        <a class="sw-btn sw-btn--primary sw-btn--block" href="${esc(inquiryHref(song))}">Song Placement Inquiry</a>
      </div>
    </article>`;
}

/* ---------- audio: on demand, one track at a time ---------- */

const audioElements = () => [...document.querySelectorAll('audio[data-sw-audio], .sw-audio audio')];

function stopAllAudio() {
  audioElements().forEach((el) => {
    if (!el.paused) el.pause();
  });
}

// "play" does not bubble, so listen in the capture phase: starting one track pauses every other.
document.addEventListener(
  'play',
  (event) => {
    if (!(event.target instanceof HTMLAudioElement)) return;
    audioElements().forEach((el) => {
      if (el !== event.target && !el.paused) el.pause();
    });
  },
  true
);

document.addEventListener(
  'error',
  (event) => {
    if (!(event.target instanceof HTMLAudioElement)) return;
    event.target.closest('.sw-audio')?.querySelector('.sw-audio__error')?.removeAttribute('hidden');
  },
  true
);

/* ---------- featured + genre browsing + title search ---------- */

const PAGE_SIZE = 12;

const featuredSection = document.querySelector('[data-sw-featured-section]');
const featuredMount = document.querySelector('[data-sw-featured]');
const genresMount = document.querySelector('[data-sw-genres]');
const gridMount = document.querySelector('[data-sw-grid]');
const emptyMount = document.querySelector('[data-sw-empty]');
const titleMount = document.querySelector('[data-sw-results-title]');
const countMount = document.querySelector('[data-sw-count]');
const noteMount = document.querySelector('[data-sw-catalog-note]');
const searchInput = document.querySelector('[data-sw-search]');
const searchClear = document.querySelector('[data-sw-search-clear]');
const moreButton = document.querySelector('[data-sw-more]');

const featuredSongs = songs.filter((song) => song.featured);
const inGenre = (song, id) => song.genre === id || song.alsoGenres.includes(id);
const countFor = (id) => songs.filter((song) => inGenre(song, id)).length;
// Genres flagged showWhenEmpty:false (e.g. Folk, R&B) appear in the navigation only once a published song uses them.
const navGenres = genres.filter((genre) => genre.showWhenEmpty !== false || countFor(genre.id) > 0);

const normalize = (text) =>
  String(text ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['\u2019`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const haystacks = new Map(songs.map((song) => [song.id, normalize(`${song.title} ${song.registeredTitle || ''}`)]));

function matchesQuery(song, query) {
  if (!query) return true;
  const hay = haystacks.get(song.id);
  return normalize(query)
    .split(' ')
    .filter(Boolean)
    .every((token) => hay.includes(token));
}

const state = { genre: 'all', query: '', shown: PAGE_SIZE, matches: [] };

if (noteMount) {
  noteMount.textContent = profile.catalogIntro || '';
}

function renderGenreNav() {
  const buttons = [{ id: 'all', label: 'All Genres', count: songs.length }, ...navGenres.map((genre) => ({ id: genre.id, label: genre.label, count: countFor(genre.id) }))];
  genresMount.innerHTML = buttons
    .map((item) => `
      <button type="button" class="sw-genre${item.id === state.genre ? ' is-active' : ''}${item.count === 0 ? ' is-empty' : ''}" data-genre="${esc(item.id)}" aria-pressed="${item.id === state.genre ? 'true' : 'false'}">
        ${esc(item.label)} <span class="sw-genre__count" aria-label="${item.count} published">${item.count}</span>
      </button>`)
    .join('');
}

function updateFooter() {
  const total = state.matches.length;
  const shown = Math.min(state.shown, total);
  if (countMount) {
    countMount.textContent = total ? `Showing ${shown} of ${total} ${total === 1 ? 'composition' : 'compositions'}` : '';
  }
  if (moreButton) {
    moreButton.hidden = total - shown <= 0;
    moreButton.textContent = `Show more compositions (${total - shown} more)`;
  }
}

function render() {
  state.shown = PAGE_SIZE;
  const isAll = state.genre === 'all';
  const searching = state.query.trim() !== '';
  const genre = genreById.get(state.genre);

  stopAllAudio();
  renderGenreNav();

  // Featured stays visible on "All Genres" with no search only, so a song never appears (or plays) twice.
  const showFeatured = isAll && !searching && featuredSongs.length > 0;
  if (featuredSection) featuredSection.hidden = !showFeatured;
  if (featuredMount) {
    featuredMount.innerHTML = showFeatured ? featuredSongs.map((song) => renderCard(song, { featured: true })).join('') : '';
  }

  const pool = showFeatured ? songs.filter((song) => !song.featured) : songs;
  const matches = pool.filter((song) => (isAll || inGenre(song, state.genre)) && matchesQuery(song, state.query));
  state.matches = matches;
  const visible = matches.slice(0, state.shown);

  titleMount.textContent = searching ? `Results for \u201c${state.query.trim()}\u201d${isAll ? '' : ` in ${genre.label}`}` : isAll ? 'More Compositions' : genre.label;
  gridMount.innerHTML = visible.map((song) => renderCard(song)).join('');

  updateFooter();

  if (matches.length) {
    emptyMount.hidden = true;
  } else {
    emptyMount.hidden = false;
    emptyMount.textContent = searching
      ? `No published song titles match \u201c${state.query.trim()}\u201d${isAll ? '' : ` in ${genre.label}`}. Try a shorter title, or ask about the full catalog in your inquiry.`
      : isAll
        ? songs.length
          ? 'Additional compositions are being added as each song is approved for public listing. Ask about the full catalog in your inquiry.'
          : 'Compositions are being added as each song is approved. Send an inquiry to ask about the catalog.'
        : `No ${genre.label} compositions are published yet. They are being added as each song is approved. Ask about this genre in your inquiry.`;
  }
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('genre');
  state.genre = requested && genreById.has(requested) ? requested : 'all';
  state.query = (params.get('q') || '').slice(0, 80);
}

function writeUrlState() {
  const url = new URL(window.location.href);
  if (state.genre === 'all') url.searchParams.delete('genre');
  else url.searchParams.set('genre', state.genre);
  if (state.query.trim()) url.searchParams.set('q', state.query.trim());
  else url.searchParams.delete('q');
  window.history.replaceState({}, '', url);
}

genresMount?.addEventListener('click', (event) => {
  const button = event.target.closest('[data-genre]');
  if (!button) return;
  state.genre = button.getAttribute('data-genre');
  writeUrlState();
  render();
  genresMount.querySelector(`[data-genre="${state.genre}"]`)?.focus();
});

let searchTimer;
searchInput?.addEventListener('input', () => {
  state.query = searchInput.value;
  if (searchClear) searchClear.hidden = state.query === '';
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    writeUrlState();
    render();
  }, 120);
});
searchInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && searchInput.value) {
    searchInput.value = '';
    searchInput.dispatchEvent(new Event('input'));
  }
});
searchClear?.addEventListener('click', () => {
  searchInput.value = '';
  searchInput.dispatchEvent(new Event('input'));
  searchInput.focus();
});

moreButton?.addEventListener('click', () => {
  // Append only: tracks that are already playing are not interrupted.
  const next = state.matches.slice(state.shown, state.shown + PAGE_SIZE);
  state.shown += PAGE_SIZE;
  gridMount.insertAdjacentHTML('beforeend', next.map((song) => renderCard(song)).join(''));
  updateFooter();
  const first = document.getElementById(`song-${next[0]?.id}`)?.querySelector('h3');
  if (first) {
    first.setAttribute('tabindex', '-1');
    first.focus();
  }
});

readUrlState();
if (searchInput) {
  searchInput.value = state.query;
  if (searchClear) searchClear.hidden = state.query === '';
}
renderProfile();
render();
/* ---------- structured data (published, verified fields only) ---------- */

const ld = songs.map((song) => {
  const item = {
    '@context': 'https://schema.org',
    '@type': 'MusicComposition',
    name: song.title,
    genre: genreById.get(song.genre)?.label
  };
  if (song.songwriters.length) item.composer = song.songwriters.map((name) => ({ '@type': 'Person', name }));
  const sameAs = [song.spotifyUrl, song.appleMusicUrl, song.youtubeUrl].map((u) => u && safeUrl(u)).filter(Boolean);
  if (sameAs.length) item.sameAs = sameAs;
  return item;
});
if (ld.length) {
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(ld).replaceAll('<', '\\u003c');
  document.head.appendChild(script);
}
