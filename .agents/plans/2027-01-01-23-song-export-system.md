---
plan_format: ainish/plan/v1
slug: song-export-system
date: 2027-01-01
status: designing
branch: feat/song-export-system
worktree: ../local-ai-gen-dj-wt-export
task_record: .agents/tasks/2027-01-01-23-song-export-system.md
operator: cursor
---

# Plan: Song Export System (Liked Songs, Playlists, and Curated Bundles)

## 1. Problem

Generated songs currently live inside deeply nested per-track folders (`outputs/YYYY-MM-DD/YYYYMMDD-HHMMSS_<slug>/`) and can only be downloaded one WAV file at a time from the browser UI. There is no way to batch-export all liked (thumbs-up) songs, export a specific playlist tag (such as `NYE2026` or `NYE Lo-Fi Stream`), export the current filtered library view, or bundle audio with track metadata (`song.txt`, `metadata.json`, `.m3u8` playlist, or embedded audio tags) for external DJ software, live streaming, or archiving.

## 2. Anchor Facts

- Each generated track is archived in `<output_dir>/<YYYY-MM-DD>/<YYYYMMDD-HHMMSS>_<slug>/{<slug>.wav,metadata.json,song.txt}` with strict path containment helpers (`validate_date_segment`, `validate_folder_segment`, `validate_audio_filename`, `assert_path_contained`) — established from `src/tracks.blood`.
- `TrackMetadata` already persists `rating` (`"" | "up" | "down"`), `like_scope`, `tags` (playlist names), `music_model`, `music_quant`, `music_size_bytes`, `llm_model`, `llm_quant`, `style`, `lyrics`, `instrumental`, `duration_s`, `sample_rate`, `seed`, and `size_bytes` — established from `src/tracks.blood`.
- `list_tracks(output_dir, TrackFilter)` already supports filtering by `rating_filter` (`up`, `down`, `unrated`, `not_down`), `tag_filter` (`""`, `"__untagged__"`, or playlist name), `date_filter`, `query`, and deterministic sorting — established from `src/tracks.blood`.
- Full-length 195s 48 kHz WAV tracks are ~37.4 MB each (`size_bytes: 37440044`); exporting 13–27 tracks as raw WAV totals ~500 MB–1 GB — established from live `GET http://127.0.0.1:8420/api/tracks` read-back (27 tracks, 13 liked) and `src/tracks.blood`.
- Server runs loopback-only (`127.0.0.1:8420`) with `http.Config { write_ms: 300_000u64 }` and non-blocking self-worker execution (`--run-job` via `LiveJobHub`), ensuring long-running work never stalls live DJ audio playback — established from `src/main.blood` and `src/jobs.blood`.
- Host tools `/usr/bin/zip`, `/usr/bin/tar`, and `/opt/homebrew/bin/ffmpeg` are installed on this machine — established from `which zip tar ffmpeg`.
- Existing library UI (`web/index.html`, `web/app.js`, `web/styles.css`) renders strictly via `textContent` / DOM helpers (zero `innerHTML`) and already exposes `sortSelect`, `tagFilterSelect`, `dateFilterSelect`, `ratingFilterSelect`, and `searchTracksInput` — established from `web/app.js`.

## 3. Plan

### Goals

- Export songs cleanly by scope: **Liked Songs** (`rating == "up"`), **Specific Playlist Tag** (e.g., `NYE2026`), **Current Filtered Library View**, **Specific Date Folder**, or **Explicitly Checked/Selected Tracks** (with optional exclude-disliked toggle).
- Produce deterministic, collision-safe filenames (e.g., `01_<slug>.wav` or `<YYYYMMDD>_<slug>.wav`), optional companion files (`song.txt` / `metadata.json` / `manifest.json` / `.m3u8` playlist), and optional audio format transcoding (`WAV` lossless copy, `FLAC`, or `MP3 320k` with embedded title/artist/genre/lyrics tags via `ffmpeg` when available).
- Handle multi-hundred-megabyte exports safely without blocking live DJ playback or OOM-ing the HTTP server (via local-folder export and/or staged downloadable `.zip` export jobs with progress + cleanup).
- Expose a clean **Export** modal/drawer in the Generated Library panel with live preview of matched track count and estimated total size before running.

### Non-goals

- Cloud/remote uploads (S3, Google Drive, SoundCloud, Spotify) — this studio is strictly local/LAN-first with zero external egress.
- Modifying or deleting source tracks inside `outputs/` during export — exports are strictly read-only copies/transcodes.
- Adding external third-party Blood packages unless strictly necessary — prefer Blood stdlib + argv-only (zero-shell) invocation of `/usr/bin/zip` / `ffmpeg` when present, failing closed with a clear message if a requested optional tool is absent.

### Constraints and invariants

- **Path containment & safe output root:** Source reads MUST pass `validate_date_segment`, `validate_folder_segment`, `validate_audio_filename`, and `assert_path_contained(settings.output_dir, ...)`. Local export targets MUST validate cleanly (no `..` traversal, no control bytes, contained inside a validated export directory such as `exports/` or operator-approved configured `export_dir`, never overwriting arbitrary system paths).
- **Zero shell interpolation:** Any invocation of `zip` or `ffmpeg` MUST use `std.sys.command` + explicit `args` array (never `sh -c`), sanitizing all track filenames/metadata args (preventing leading-dash flag injection with `--` or resolved paths).
- **Non-blocking DJ playback:** Exports > 1 track or transcodes MUST NOT block the `http.serve_with` loop; use a bounded background worker or staged export job (with progress polling, cancellation, and retention pruning of old export archives).
- **XSS & security headers:** All new frontend export UI renders strictly via `textContent` / `document.createElement` (zero `innerHTML`) and preserves existing CSP/security headers.
- **No silent downgrade:** If the user selects `MP3`/`FLAC` or `.zip` and `ffmpeg`/`zip` is unavailable on the host, fail closed with an actionable error instead of silently returning raw WAV.

### Proposed architecture

```mermaid
flowchart TD
    UI["Library Export Button + Export Modal"] -->|"POST /api/exports/preview"| Preview["server.blood + exports.blood: filter tracks & sum bytes"]
    UI -->|"POST /api/exports (scope, format, delivery, include_meta)"| ExportAPI["server.blood: validate & enqueue export job"]
    ExportAPI -->|"spawn --run-export <id> or bounded worker"| Worker["exports.blood: copy/transcode WAVs, write manifest/M3U8, optional zip"]
    Worker -->|"read-only contained reads"| Outputs["outputs/YYYY-MM-DD/..."]
    Worker -->|"atomic staged write"| ExportsDir["exports/<timestamp>_<slug>/ or <slug>.zip"]
    UI -->|"GET /api/exports/{id} -> download"| Download["GET /api/exports/{id}/download (streaming/ranged ZIP) or local path readout"]
```

### Interfaces and data

- **New backend module (`src/exports.blood`):**
  - `ExportScope`: `"liked" | "playlist" | "current_filter" | "date" | "selected" | "all_not_down"`
  - `ExportFormat`: `"wav" | "flac" | "mp3"` (exact subset confirmed in §7 Open Decisions)
  - `ExportDelivery`: `"folder" | "zip"` (local `exports/<stamp>_<name>/` folder vs downloadable `.zip` archive, or both)
  - `ExportRequest`: `{ scope, playlist_tag, date_filter, rating_filter, query, sort, track_ids, format, delivery, include_lyrics_txt, include_metadata_json, include_m3u8, export_name }`
  - `ExportPreviewResponse`: `{ track_count, total_audio_bytes, estimated_size_label, tracks: Vec<ExportTrackBrief>, capabilities: { has_zip, has_ffmpeg } }`
  - `ExportJob`: `{ id, status, stage_message, completed_tracks, total_tracks, output_path, download_url, archive_size_bytes, created_at, error }`
- **REST API (`src/server.blood`):**
  - `POST /api/exports/preview` — dry-run selection count, track list preview, and estimated size.
  - `POST /api/exports` — enqueue non-blocking export job (`202 Accepted`).
  - `GET /api/exports` / `GET /api/exports/{id}` — list & poll export job progress/history.
  - `GET /api/exports/{id}/download` — download completed `.zip` archive (path-contained inside `exports_dir`, `Content-Disposition: attachment`).
- **Config (`src/config.blood`):**
  - Optional defaulted `pub export_dir: str = "exports"` on `Settings`, validated via `validate_output_dir`.
- **Frontend (`web/index.html`, `web/app.js`, `web/styles.css`):**
  - **Export** button in Generated Library header (and quick **Export This Playlist** action inside `.library-playlist-bar`).
  - Optional multi-select checkboxes on Library cards (when in Select mode) for ad-hoc `selected` exports.
  - Export modal with scope selector (`Liked Songs`, `Playlist`, `Current View`, `Date Folder`, `Selected Tracks`), format/include toggles, live preview (`N tracks · X MB`), progress indicator, and download link / saved folder path.

### Files and symbols

- `src/exports.blood` — new module for export selection, filename numbering/sanitization, local folder copy, optional argv-safe `ffmpeg` transcode + metadata tagging, `.m3u8`/`manifest.json` generation, optional argv-safe `zip` bundling, and export job persistence/pruning.
- `src/config.blood` — add defaulted `export_dir: str = "exports"` on `Settings` and validate in `validate_settings`.
- `src/main.blood` — add `--run-export <export_id>` worker dispatch mode alongside `--run-job`.
- `src/server.blood` — add `/api/exports/preview`, `/api/exports`, `/api/exports/{id}`, `/api/exports/{id}/download` routes.
- `web/index.html`, `web/app.js`, `web/styles.css` — Export button, Export modal, live preview, progress polling, and download trigger.
- `src/pipeline_tests.blood` & `src/server_tests.blood` — unit & HTTP tests for selection scopes, path traversal rejection, flag-injection safety, manifest/M3U8 output, and export job lifecycle.
- `llms.txt` — DOX pass documenting `src/exports.blood` and export contracts.

### Alternatives considered

| Alternative | Why rejected |
|---|---|
| Synchronous in-memory ZIP in `POST /api/exports` | 13–27 WAV tracks equal 500 MB–1 GB, risking HTTP write timeouts (`write_ms: 300_000`), high memory spikes, and stalling live DJ audio streaming. |
| Browser-side JS ZIP assembly (`fetch` every WAV into Blob) | Duplicates 500 MB–1 GB inside browser tab RAM, cannot transcode to MP3/FLAC, and cannot write directly to a clean local folder. |
| Shelling out via `sh -c "zip ..."` or `sh -c "ffmpeg ..."` | Introduces command-injection surface from untrusted LLM-generated song titles/tags; argv-only `std.sys.command` avoids shell parsing completely. |

### Risks and mitigations

| Risk | Mitigation |
|---|---|
| Exporting 500 MB+ WAVs fills disk or stalls live playback | Run exports in isolated `--run-export` worker process, enforce bounded export archive retention (e.g., prune old staged zips), and preview exact byte size before starting. |
| Path traversal or symlink escape on source tracks or export destination | Reuse `validate_date_segment`/`validate_folder_segment`/`assert_path_contained` on reads and strict `validate_output_dir` + containment on export paths. |
| Malicious/unusual song title or lyrics injecting flags into `ffmpeg`/`zip` | Pass resolved absolute paths, sanitize slugs via `sanitize_slug`, use `--` / explicit `-metadata key=val` argv entries, and never invoke a shell. |
| Duplicate track slugs inside a single export folder | Prefix exported files with deterministic sort index (`01_<slug>.wav`, `02_<slug>.wav`) or date-stamp + numeric dedup suffix. |

## 4. Clarifications

### 4.1 Export foundation & reuse of existing track filters

- **Question:** Can exports reuse `TrackMetadata` ratings (`up`/`down`) and playlist `tags` directly without migrating `outputs/`?
- **Options:** 1. (Recommended) Reuse `list_tracks` + `TrackFilter` (`rating_filter`, `tag_filter`, `date_filter`, `query`, `sort_key`); 2. Build a separate export index DB.
- **Selected:** Reuse `list_tracks` + `TrackFilter` directly from `src/tracks.blood`.
- **Trade-off accepted:** Export preview scans `outputs/` metadata files on demand (fast for hundreds of tracks; zero index drift).
- **asked:** resolved from code
- **resolved by:** `src/tracks.blood` (`TrackMetadata`, `TrackFilter`, `list_tracks`).

## 5. Todos

- [ ] **T1** Resolve §7 Open Decisions with the operator at the start of the new chat (`AskQuestion`) and advance plan `status` from `designing` to `implementing`.
  - from: §7 | done when: delivery mode, audio formats, companion files, and folder/naming convention are locked in §4 | verify: `grep '^status: implementing$' .agents/plans/2027-01-01-23-song-export-system.md`
- [ ] **T2** Add `Settings.export_dir` validation in `src/config.blood` and implement `src/exports.blood` (track selection preview, safe folder copy, optional argv-safe `ffmpeg`/`zip` worker, `manifest.json` + `.m3u8`, atomic status files, and pruning).
  - from: §3 | done when: `blood check && blood lint` passes cleanly on `src/exports.blood` | verify: `blood check && blood lint`
- [ ] **T3** Wire `--run-export` worker mode in `src/main.blood` and REST endpoints (`/api/exports/preview`, `/api/exports`, `/api/exports/{id}`, `/api/exports/{id}/download`) in `src/server.blood`.
  - from: §3 | done when: export routes compile, enforce path containment, and pass HTTP route tests | verify: `blood test`
- [ ] **T4** Build the Export modal, quick playlist export button, live size/count preview, progress polling, and download/path UX in `web/index.html`, `web/app.js`, and `web/styles.css` (strictly `textContent`-only).
  - from: §3 | done when: `node --check web/app.js` passes and live UI exports liked/playlist tracks cleanly | verify: `node --check web/app.js`
- [ ] **T5** Add unit & HTTP regression tests in `src/pipeline_tests.blood` and `src/server_tests.blood`, update `llms.txt` (+ `ainish-context sim-append`), verify live E2E export, and open PR to `main`.
  - from: §3 | done when: all Blood, OpSec, PQC, SIM, context-verify, and GitHub CI gates pass | verify: `blood test && node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py && ainish-coder --context-verify`

## 6. Verification

- `blood check && blood lint && blood test && blood build -o ./live_ai_dj` — `ok: check`, `0 lint findings`, all tests pass, binary builds cleanly.
- `node --check web/app.js` — exit `0`.
- Live ephemeral-port E2E export test — exports Liked Songs and a specific Playlist tag, verifies audio files + companion metadata/playlist intact and zero path-escape vectors.
- `node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py && python3 .github/scripts/opsec/sim-gate.py && ainish-coder --context-verify` — all PASS.

## 7. Open Decisions

- **Export delivery mode:** Local folder copy under `exports/<name>/` (fast, zero browser RAM for 500 MB+ WAV sets), browser `.zip` download, or support **both** (Recommended)? — settled by operator in the new chat.
- **Audio format options:** Lossless `WAV` copy only, or also optional `FLAC` / `MP3 320k` transcoding with embedded metadata tags via `/opt/homebrew/bin/ffmpeg` (Recommended)? — settled by operator in the new chat.
- **Companion bundle contents:** Audio files only, or also include `song.txt` (lyrics/style/model), `metadata.json` / `manifest.json`, and an `.m3u8` playlist file (Recommended)? — settled by operator in the new chat.
- **Folder layout & filename format:** Flat numbered folder (`01_seven-fires-burning-2027.wav` — great for USB sticks / DJ decks like Rekordbox/Serato/OBS) vs subfolders grouped by playlist/date? — settled by operator in the new chat.
- **Optional follow-up verify:** Confirm whether Unsloth `POST /v1/audio/run` auto-switches quantizations when passed an unloaded `:F16` / `:Q4_0` model ID from the Music dropdown (or if an explicit Unsloth model-load endpoint is needed to switch quants directly from the DJ UI). — settled by live check in the new chat if desired.
