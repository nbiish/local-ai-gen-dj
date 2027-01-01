---
plan_format: ainish/plan/v1
slug: live-quant-250s-feedback-meta
date: 2027-01-01
status: implementing
branch: feat/live-quant-250s-feedback-meta
worktree: ../local-ai-gen-dj-wt-status-quant-250s-fb
task_record: .agents/tasks/2027-01-01-23-live-quant-250s-feedback-meta.md
operator: cursor
---

# Plan: Live `/v1/status` Quantization Fix, 250s Duration Preset, and Per-Generation Taste Feedback Info

## 1. Problem

Three issues currently affect generation accuracy and visibility: (1) the Music Generation Model dropdown and saved tracks report `Q8_0` even when `F16` is actually loaded on Unsloth Studio, (2) there is no one-click `250s` duration preset despite `250s` being the sweet spot for complete intro-to-outro songs, and (3) saved generations and active jobs do not record or display which Taste Feedback mode (`auto` / `style` / `lyrics` / `off`) and liked/avoid counts informed the track.

## 2. Anchor Facts

- Live Unsloth `GET /api/inference/audio/model-options?model=audio-cpp/ACE-Music-V1-Flash-GGUF` returns the catalog default `gguf_variant: "Q8_0"` even while `F16` is actively loaded, whereas `GET /v1/status` returns the true serving state (`serving: ["audio-cpp/ACE-Music-V1-Flash-GGUF", "unsloth/Muse-Glimmer-1.5-30B-GGUF"]`, `serving_quants: ["F16", "NVFP4"]`, `active_model`, `gguf_variant: "F16"`, `audio_gguf_file: "ace-music-v1-flash-f16.gguf"`) in `< 700ms` even mid-render — established from live LAN Unsloth probe and `src/unsloth.blood`.
- Duration presets live in `.duration-presets` inside `web/index.html` and sync via `setDurationSeconds` / `syncDurationPresetButtons` in `web/app.js` — established from `web/index.html` and `web/app.js`.
- `TrackMetadata` (`src/tracks.blood`), `DraftResponse` / `GenerateRequest` / `PreparedGeneration` (`src/unsloth.blood`), and `GenerationJob` (`src/jobs.blood`) all use `@derive(std.Json)` with defaulted fields for backwards compatibility with existing `metadata.json` files — established from `src/tracks.blood`, `src/unsloth.blood`, and `src/jobs.blood`.

## 3. Plan

### Goals

- Detect the true live quantization of every loaded music and LLM model from `GET /v1/status` (`serving`/`serving_quants` + `active_model`/`gguf_variant`/`audio_gguf_file`) during model discovery and pre-render preparation, matching exact variant `size_bytes` (`10.3 GB` for `F16`, `6.8 GB` for `Q8_0`, `4.9 GB` for `Q4_0`).
- Add a one-click `4:10 (250s)` duration preset button in the Generation Deck without clamping LLM duration scaling below `250s`.
- Persist `feedback_mode`, `liked_songs_used`, `avoid_cues_used`, and `liked_song_titles` on every generation (preserving them across `Draft -> Generate from Draft` handoff), write them into `song.txt`, allow searching by feedback mode, and display them on Library track cards, Track Details modal, and Active Generation Queue cards.

### Non-goals

- Modifying existing `outputs/` track metadata during this PR (tonight's `23:17Z+` `Q8_0` -> `F16` correction will run cleanly on rollout after merge).
- Changing Unsloth Studio's internal 240s audio ceiling (keep sending `250s` so the LLM paces full intro-to-outro lyrics/arrangement cleanly).

### Constraints and invariants

- Maintain 100% backwards compatibility with all legacy `metadata.json` and `job.json` files via defaulted struct fields.
- Keep `GET /v1/status` enrichment best-effort and short-timeout so non-Unsloth or offline servers never fail.
- Keep all new frontend DOM nodes strictly `textContent` / `createElement` (zero `innerHTML`).

### Files and symbols

- `src/unsloth.blood` — `parse_unsloth_status_serving_quants`, `enrich_unsloth_models_metadata`, `fetch_live_loaded_quant`, `lookup_cached_size_for_quant`, `draft_song_with_llm`, `prepare_song_generation`, `save_track_for_prepared`.
- `src/tracks.blood` — `TrackMetadata`, `NewTrackInput`, `format_feedback_mode_label`, `format_feedback_summary_line`, `format_song_text`, `track_matches_query`.
- `src/jobs.blood` — `GenerationJob`, `build_queued_job_record`, `execute_job_from_disk`.
- `web/index.html`, `web/app.js`, `web/styles.css` — `4:10 (250s)` preset button, `state.activeDraft` feedback handoff, and feedback info rendering in Library cards, Track Details modal, and Job Queue.
- `src/pipeline_tests.blood`, `llms.txt` — regression tests and DOX update.

## 4. Clarifications

### 4.1 Backfill scope for tracks mislabeled Q8_0

- **Question:** How should existing tracks labeled `Q8_0` be handled on rollout once PR merges?
- **Options:** 1. (Recommended) Fix only tonight's `23:17Z+` tracks (plus active render) back to `F16`, keeping `08:28Z–10:46Z` as `Q8_0`; 2. Update all 12 to `F16`; 3. Leave untouched.
- **Selected:** Fix only tonight's `23:17Z+` tracks (plus active job) back to `F16`; keep `08:28Z–10:46Z` as `Q8_0`.
- **Trade-off accepted:** Preserves earlier morning `Q8_0` tracks accurately while fixing tonight's `F16` takes on rollout.
- **asked:** operator

### 4.2 Delivery mode

- **Question:** Implement and open PR for review vs auto-merge & restart?
- **Selected:** Implement the full plan now in a worktree and open a PR for review.
- **asked:** operator

## 5. Todos

- [x] **T1** Replace `/api/inference/audio/model-options` loaded-quant lookup with authoritative `GET /v1/status` (`parse_unsloth_status_serving_quants`) in `src/unsloth.blood` and live pre-render quant check in `prepare_song_generation`.
  - from: §3 | done when: live LAN probe shows `ACE-Music-V1-Flash-GGUF (F16 · 10.3 GB)` as `loaded: true` | verify: `blood test`
- [x] **T2** Persist `feedback_mode`, `liked_songs_used`, `avoid_cues_used`, and `liked_song_titles` across `src/tracks.blood`, `src/unsloth.blood`, and `src/jobs.blood` (including Draft -> Generate handoff and `song.txt`).
  - from: §3 | done when: `TrackMetadata` & `song.txt` record feedback mode and counts cleanly | verify: `blood check && blood lint && blood test`
- [x] **T3** Add `4:10 (250s)` preset button and display generation feedback mode/counts/titles in Library cards, Track Details modal, and Active Job Queue (`web/index.html`, `web/app.js`, `web/styles.css`).
  - from: §3 | done when: `node --check web/app.js` passes and zero `innerHTML` used | verify: `node --check web/app.js`
- [x] **T4** Add unit & HTTP stub tests in `src/pipeline_tests.blood`, update `llms.txt` (+ `ainish-context sim-append`), verify live LAN read-back + OpSec/PQC/SIM/context-verify gates, and open PR.
  - from: §3 | done when: all local and GitHub CI checks pass | verify: `blood check && blood lint && blood test && blood build -o ./live_ai_dj`

## 6. Verification

- `blood check && blood lint && blood test && blood build -o ./live_ai_dj` — `ok: check`, `0 lint findings`, all tests pass.
- `node --check web/app.js` — exit `0`.
- Live ephemeral-port probe against LAN Unsloth — confirms `ACE-Music-V1-Flash-GGUF` (`loaded: true`) resolves to `F16` / `10.3 GB` and `Q8_0 · 6.8 GB` / `Q4_0 · 4.9 GB` appear as available.
- `node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py && python3 .github/scripts/opsec/sim-gate.py && ainish-coder --context-verify` — all PASS.

## 7. Open Decisions

- None.
