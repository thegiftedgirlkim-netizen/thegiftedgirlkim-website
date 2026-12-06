# Songwriter Portfolio — Adding & Editing Songs

Page: `/songwriter.html`  ·  Catalog file: **`src/data/songwriter-catalog.json`** (the only file you edit).

No HTML or CSS changes are needed to add or update a song. The catalog holds all **53 singles**; a song goes live only when it is marked published.

**Easiest way to review and update songs: the local Catalog Review page** (next section). You only need to hand-edit the JSON for things the review page deliberately does not do (adding a brand-new song, audio, identifiers).

## Catalog Review page (local only)

```bash
npm run songwriter:review      # then open http://127.0.0.1:5248/
```

For each of the 53 songs Kim can see the cover, the full-length player (only where a signed MOOD 411 approval exists), the recovered lyrics beside the player, and what is still missing. She can:

- approve or hold the **lyrics** (pick the source, edit, tick "approve"; unapproved lyrics are never written to the catalog file);
- set the **genre** (including Folk and R&B) and extra genres, and confirm it;
- enter and verify **songwriting contributions** (name, role, share %);
- fill in the **AI-assisted production disclosure** (status, statement, "show publicly");
- add Spotify / Apple Music / YouTube links, choose **Featured**, set **Draft or Published**, and write private notes.

"Save changes" writes straight to `src/data/songwriter-catalog.json` (after validation, with a dated backup in `songwriter-staging/review/backups/`). Nothing is deployed or committed.

**Streaming authorization is separate and read-only.** The review page cannot create, edit or remove `audio` or `verified.audio`; the server refuses such requests and checks after every save that authorization is unchanged. Authorization comes only from the signed approvals in MOOD 411 Music. Publishing a song (Draft → Published) never grants streaming.

The tool lives in git-ignored `songwriter-staging/review/`, binds only to `127.0.0.1`, and is excluded from the production build (the Vite dev server also refuses to serve `songwriter-staging/`). The six priority songs (On My Knees, Undercover, Jailhouse Religion, Delete My Number, Release Me, Two Hearts) are pinned at the top under "Review first".

## Publishing rules

- A song appears on the website **only when `"status": "published"`**.
- `"status": "draft"` songs are removed from the public build entirely. So are the `notes` field and the internal fields (`genreSource`, `ascapStatus`, `verified`, `audio.approvedBy`, `audio.approvedAt`).
- A detail is shown **only when it has a value AND its flag under `verified` is `true`**:

| Field | Flag | Shown as |
|-------|------|----------|
| `credits.songwriters` | `verified.credits` | Songwriter(s) |
| `ascapWorkId` | `verified.ascapWorkId` | ASCAP Work ID |
| `isrc` | `verified.isrc` | ISRC |
| `lyrics` | `verified.lyrics` | Expandable Lyrics |
| `audio` | `verified.audio` | "Full-length listening" player |
| `aiDisclosure.statement` | `verified.aiDisclosure` | "Production" line (only when status is not `unreviewed`) |
| `genre` | `verified.genre` | (informational; the genre chip is always shown, the flag records Kim's confirmation) |

**Lyrics rule:** `lyrics` may be present in the catalog file only when `verified.lyrics` is `true`. The repository is public, so unapproved lyrics are kept in `songwriter-staging/` and the validator reports an error if they appear in the catalog.

Never guess a credit, identifier, link, genre or lyric. Leave it `null` until Kim supplies and approves it.

**Do not claim ASCAP or publisher status that has not been granted.** `ascapStatus` is `"registered"` only for songs that have an ASCAP Work ID; the others are `"awaiting-registration-review"`. The ASCAP publisher application for GGK 411 MUSIC PUBLISHING is still pending: do not describe GGK 411 as an approved publisher anywhere on the site.

## What the notes in each song mean

Every song's `notes` list starts with `UNPUBLISHED:` (drafts), then `REVIEW:` items (ambiguous matches or conflicting sources that Kim must decide) and `MISSING:` items (information not found yet). Remove a note when it is resolved.

## Add a new song

Copy any entry in `songs[]`, then change at least:

```json
{
  "id": "my-new-song",            // lowercase-kebab-case, unique
  "status": "draft",              // keep "draft" until approved
  "featured": false,              // true = shown in Featured Compositions
  "order": 60,                    // lower number = listed first
  "title": "My New Song",
  "genre": "country",             // christian-worship | country | rock | pop | rap-hip-hop | inspirational | folk | rnb
  "alsoGenres": ["pop"],          // optional extra Browse-by-Genre categories
  "recordingArtist": "MOOD 411"
}
```

Optional fields (use `null` or leave empty when not available):

| Field | Notes |
|-------|-------|
| `artwork` | `{ "src": "/assets/songwriter/artwork/my-new-song.jpg", "alt": "…", "width": 800, "height": 800 }`. Put the image in `public/assets/songwriter/artwork/`. Use the original GGK album cover; never a generated replacement. Without artwork a neutral placeholder tile is shown. |
| `audio` | Full-length listening: `{ "src": "https://media.thegiftedgirlkim.com/mood411/v1/audio/<hash>/<trk_id>.mp3", "format": "mp3", "durationSec": 247, "approvedBy": "…", "approvedAt": "…" }`. Only the approved public MOOD 411 media location is accepted (see below). Set `verified.audio` to `true` once Kim has signed off on public on-demand streaming. |
| `spotifyUrl` | `https://open.spotify.com/track/<id>` |
| `spotifyEmbedUrl` | `https://open.spotify.com/embed/track/<id>`. Optional: it is derived from `spotifyUrl` when omitted. |
| `appleMusicUrl` | `https://music.apple.com/…` |
| `youtubeUrl` | `https://www.youtube.com/…` or `https://youtu.be/…` |
| `otherLinks` | `[{ "label": "Bandcamp", "url": "https://…" }]` |
| `lyrics` | Plain text; line breaks are preserved. Section labels look like `[Verse 1]`. |
| `credits.songwriters` | `["Kimberly Haggy", "Co-writer Name"]` |
| `credits.contributions` | `[{ "name": "Kimberly Haggy", "role": "Lyrics & music", "share": 100 }]` (roles: Lyrics & music, Lyrics, Music, Arrangement, Other). Entered in the review page; shares should total 100. |
| `aiDisclosure` | `{ "status": "unreviewed \| ai-assisted \| human-only \| mixed", "statement": "…" }`. Shown publicly only when `verified.aiDisclosure` is true. |
| `ascapWorkId` | Digits only. |
| `isrc` | 12 characters, e.g. `USXXX2600001`. |
| `registeredTitle` | The title exactly as submitted when it differs from the display title (it is searchable). |
| `notes` | Private to-do notes. Never published. |

A published song needs at least one approved way to listen: verified `audio`, a Spotify link, an Apple Music link, a YouTube link, or another link.

When Kim has approved everything: set the `verified` flags that apply, then change `status` to `"published"`.

## Full-length audio (how playback works, and the safety limits)

- Players use `preload="none"`: **nothing downloads until a visitor presses play. There is no autoplay.**
- Starting one track pauses any other track on the page, so only one locally hosted recording plays at a time.
- The build **rejects** any audio URL that is not `https://media.thegiftedgirlkim.com/mood411/v1/audio/…` (no query strings, no other hosts), any signed or private storage URL (`X-Amz-…`, `r2.cloudflarestorage.com`, `*.r2.dev`), local file paths, and any title listed in the local, git-ignored `songwriter-staging/private-titles.txt` (private songs).
- Audio comes only from tracks listed in the MOOD 411 Music catalog with a signed `public-on-demand-streaming` approval (kept in the MOOD 411 Music app, outside this repository). A recording that is merely "authorized for GGK Radio 411" is **not** approved for the website.

## Staged material for unpublished songs (local only)

Artwork and lyrics recovered for songs that are not yet public are kept in **`songwriter-staging/`** (git-ignored, never built or deployed):

- `songwriter-staging/artwork/<song-id>.jpg` — 800×800 copies of the original GGK covers (the three covers Kim supplied directly — Dad's Girl, Light The Candle, Song of Scripture — are treated as confirmed; as-supplied originals are kept untouched in `songwriter-staging/originals/`)
- `songwriter-staging/recovery-map.json` — where each song's recording, studio project, cover and lyrics came from, plus staged lyrics text

After Kim approves a song, move its material into the public catalog with:

```bash
npm run songwriter:promote -- <song-id> --artwork --lyrics
# songs with several same-title studio projects: add --project=<ss_id>
```

The helper copies the cover into `public/assets/songwriter/artwork/`, fills in `artwork`, and fills in `lyrics` with `verified.lyrics = true`. It never changes `status`, audio, Spotify links or identifiers. Edit those in the JSON yourself, then run `npm run validate-songwriter`.

## Genres

Defined once in `genres[]` at the top of the file. Add a genre by adding an entry (`id`, `label`, `short`); it then appears in the genre navigation automatically. Folk and R&B are defined with `"showWhenEmpty": false`: their chips stay hidden on the public page until a published song uses them. A song is listed under its `genre` and every `alsoGenres` entry. The count on each genre chip includes both.

## Search

The page searches song titles (and `registeredTitle`). It ignores capitals, apostrophes and punctuation, and combines with the genre filter. The link `songwriter.html?genre=country&q=faith` opens a filtered view.

## Check your work

```bash
npm run validate-songwriter     # lists published/draft songs, warnings, and errors
```

`npm run build` runs the same check and stops on errors (bad ids, unknown genre, malformed links, unapproved audio hosts, private URLs, missing artwork file, and so on). Warnings never block the build. A warning such as "filled in but not verified" means the value is correctly staying hidden.

## Preview drafts locally

Drafts are hidden even in development. To see them while editing:

```powershell
$env:SONGWRITER_PREVIEW_DRAFTS = "1"; npx vite --port 5247 --strictPort
```

Never deploy from that session; `npm run build` always excludes drafts.

## Inquiry buttons

Every card and the page header use a prefilled email to `profile.contactEmail`. The subject is `Song Placement Inquiry: <song title>`. Change the address in `profile.contactEmail`. The static fallback links in `songwriter.html` should match.
