# Plan: `current_playlist` Auto-DJ Queue, Per-Song Playlist Tags & Lyrics `+ Section` Menu

- **Date:** 2027-01-01 (04 UTC)
- **Branch:** `feat/current-playlist-tags-and-sections`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model

We are protecting local track metadata (`outputs/<YYYY-MM-DD>/<folder>/metadata.json` and `song.txt`), `settings.json`, and browser DOM rendering from path traversal, partial JSON writes, XSS via user-supplied playlist tag names, and unbounded tag payloads. Mitigations: `POST /api/tracks/{date}/{folder}/tags` validates `date` and `folder` segments and enforces symlink-resolved `assert_path_contained`, writes `metadata.json` atomically (`tmp` + `rename`), sanitizes tag names (`1..=40` printable chars without control chars or commas, max `16` tags per track, case-insensitive deduplication), validates `Settings.current_playlist` with the same rules, and renders all tag pills, selectors, and section menu entries exclusively via `textContent` (zero `innerHTML`).

## Changes

1. **Backend (`src/config.blood`, `src/tracks.blood`, `src/unsloth.blood`, `src/server.blood`):**
   - `Settings.current_playlist: str = ""` (`""` = `"All Songs"`, or any sanitized playlist tag name), validated in `validate_settings`.
   - `TrackMetadata.tags: Vec<str> = []` (backwards compatible with existing `metadata.json` files lacking `"tags"`), `NewTrackInput.tags`, `GenerateRequest.tags`, `TrackFilter.tag_filter`, and `TrackListResponse.tags` (sorted unique playlist tags across the entire library).
   - `sanitize_playlist_tag`, `normalize_playlist_tags`, and `update_track_tags` (atomic `metadata.json` + `song.txt` rewrite under symlink containment).
   - `GET /api/tracks` accepts `?tag=<playlist|__untagged__>`; add `POST /api/tracks/{date}/{folder}/tags` (`UpdateTagsRequest` -> `UpdateTagsResponse`).
2. **Frontend (`web/index.html`, `web/styles.css`, `web/app.js`):**
   - Specialty **`current_playlist`** Auto-DJ variable (`state.currentPlaylist`, persisted via `settings.current_playlist`) with its own independent queue (`state.currentPlaylistTracks`) decoupled from right-hand Library browsing/filtering!
   - Bottom sticky Live DJ Deck shows **`Current Playlist`** selector (`All Songs` + all user tags), live queue indicator (`Current Playlist: <name> · N tracks`), and Auto-DJ playback that seamlessly advances across all waiting songs in `current_playlist` (never cutting off an actively playing track when a newly generated song finishes, and automatically starting when idle + Auto-DJ is on).
   - Fast inline per-song playlist tagging on every finished track card (tag pills with `×` remove + inline `+ Tag` input with autocomplete `<datalist id="playlistTagsList">`) + Tag filter dropdown (`All Playlists`, `Untagged`, or specific tag) + "Set as Current Playlist" shortcut + optional pre-tag field on Generation Deck + Track Details modal tag editor.
   - Lyrics **`+ Section`** button & floating popover menu (`Intro`, `Verse`, `Pre-chorus`, `Chorus`, `Bridge`, `Outro`) inserting schema-aware bracketed section tags (`[intro]`/`[Intro]`, etc.) directly at cursor with proper spacing.
3. **Tests (`src/pipeline_tests.blood`, `src/server_tests.blood`):**
   - Test tag sanitization/dedup, legacy `metadata.json` decode without `tags`, `update_track_tags`, `?tag=` filtering (including `__untagged__`), `Settings.current_playlist` validation, and `POST /api/tracks/{date}/{folder}/tags` route.

## Acceptance Criteria

- `node --check web/app.js`, `blood check --all-errors`, `blood lint` (0 findings), `blood test`, `blood build -o ./live_ai_dj`, and `opsec-gate` all pass.
- PR passes all GitHub CI checks, merges to `main`, worktree is removed, and the singular `./live_ai_dj` server is restarted on `main`.
- Verified live in Brave via `cua-driver mcp`: `+ Section` popover works, songs can be tagged into playlists, organizing a different tag in Generated Library does not disturb `Current Playlist` Auto-DJ deck, and Auto-DJ advances through waiting songs in `current_playlist`.
