# Plan: Busy-Render Model Discovery Cache & Duration Preset Reattach Sync

- **Date:** 2027-01-01 (03 UTC)
- **Branch:** `fix/models-cache-during-render`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model

We are protecting the loopback DJ server (`127.0.0.1:8420`) and user workflow from 15-second `/api/models` stalls and false `LAN: unreachable` alerts when Unsloth Studio's `audiocpp_server.exe` is busy rendering a full-length song. The cache file (`<config_dir>/models_cache.json`) stores only model IDs/capabilities (`ModelsDiscoveryResponse`), never secrets (only `secret_var` name), is written atomically with `0600` permissions, and is keyed by matching instance URL so URL changes in Settings never serve stale host data.

## Changes

1. **`src/unsloth.blood`:**
   - Add `save_models_cache` / `load_models_cache` (`<config_dir>/models_cache.json`, atomic rename).
   - Add `discover_models_with_busy_cache(cfg_dir, settings, jobs)`: skips slow `/v1/models` probes for any instance with an active `generating_audio` job when a matching-URL cached snapshot exists, returning cached models immediately (`< 20ms`) with `reachable: true` and `hint: "Rendering audio — using cached models until render finishes."`.
2. **`src/server.blood`:**
   - Route `GET /api/models` through `discover_models_with_busy_cache(cfg_dir, settings, JobHub.list_jobs())`.
3. **`web/app.js`:**
   - Show `${label}: rendering (...)` in the green status pill when `probe.reachable && probe.hint` indicates an active render.
   - Sync `setDurationSeconds(job.duration_s)` in `startPollingJob` so browser reloads mid-render highlight the matching duration preset (`3:15 (195s)`).
4. **`src/pipeline_tests.blood`:**
   - Add unit test verifying cache save + instant busy-render cache hit with zero `/v1/models` timeout.

## Acceptance Criteria

- `node --check web/app.js`, `blood check --all-errors`, `blood lint` (0 findings), `blood test`, `blood build`, and `opsec-gate` all pass.
- PR #5 passes GitHub CI, merges onto `main`, worktree removed, singular `./live_ai_dj` restarted on `main`, and Brave tab visually verified showing both `New Year's Eve Anthem` (3:14) and `Midnight Rhodes Dream` (0:20) with `LAN: online (1 music, 1 LLM loaded)`.
