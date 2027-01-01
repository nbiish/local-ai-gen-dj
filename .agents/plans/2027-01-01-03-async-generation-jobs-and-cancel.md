# Plan: Non-Blocking Async Generation Jobs, Live Stage Updates & Unsloth Render Cancel

- **Date:** 2027-01-01 (03 UTC)
- **Branch:** `feat/async-generation-jobs`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model

We are protecting the operator's loopback DJ server (`127.0.0.1:8420`), dated `outputs/` files, and `pqc-secrets` credentials from server starvation/DoS during multi-minute music renders, malformed `job_id`/`cancel_id` inputs, and unbounded queue/memory growth. Worst realistic defect would be blocking playback or leaking unbounded jobs/threads; mitigations are a bounded channel queue (`cap = 8`), bounded job history (`24` entries), strict `^[A-Za-z0-9_-]{8,64}$` validation on `job_id`/`cancel_id` matching Unsloth's `AudioCancelRequest` schema, zero secrets persisted in job records, and failing closed when the queue is full.

## Problem Observed During Live LAN Verification

Live end-to-end verification against LAN Unsloth (`audio-cpp/ACE-Music-V1-Flash-GGUF` + `unsloth/Muse-Glimmer-1.5-30B-GGUF`) succeeded and produced our first full dated track (`Midnight Rhodes Dream`, 20s 48kHz stereo WAV), but exposed three real-world UX issues:
1. Rendering a 20s song on local Vulkan takes ~5–6 minutes, during which Blood's synchronous `http.serve_with` handler blocked all other HTTP routes (track playback, `Range 206` seeking, library listing, model refresh, and page reloads).
2. Long synchronous `fetch('/api/generate')` requests risk browser/client timeouts and provide no intermediate pipeline stage visibility (such as showing the LLM-drafted Title, Style, and Lyrics while audio rendering runs).
3. Users had no way to cancel an in-flight Unsloth music render via `POST /v1/audio/cancel`, and changing the Music or LLM dropdown did not persist `selected_music_model` / `selected_llm_model` across reloads.

## Changes

1. **`src/jobs.blood` (new module):**
   - `GenerationJob`, `JobQueueItem`, `JobStore`, and `service JobHub` (`LiveJobHub` + `StubJobHub` for unit tests).
   - Dedicated background worker run inside `scope { let worker = fork { ... } }` on `PoolTasks` so `http.serve_with` never blocks while Unsloth drafts lyrics or renders WAV audio.
   - Tracks staged progress (`queued` -> `drafting_llm` -> `generating_audio` -> `saving_track` -> `completed` | `cancelled` | `failed`) and exposes drafted title/style/lyrics immediately after the LLM step.
   - Supports cancellation (`POST /api/jobs/{id}/cancel`), forwarding `{"cancel_id": "<job_id>"}` to Unsloth `POST /v1/audio/cancel` for active audio renders.
2. **`src/unsloth.blood`:**
   - Add `cancel_id: str` to `AudioRunParams` and emit `"cancel_id"` in `build_audio_run_json` when present.
   - Add `cancel_unsloth_audio_run(endpoint, cancel_id)` for `POST /v1/audio/cancel`.
   - Split generation into reusable stage helpers (`prepare_song_generation` + `render_prepared_song` + `save_rendered_song`) shared by both synchronous `POST /api/generate` and the async background worker.
3. **`src/server.blood` & `src/main.blood`:**
   - Add `POST /api/jobs/generate` (`202 Accepted`), `GET /api/jobs`, `GET /api/jobs/{id}`, and `POST /api/jobs/{id}/cancel`.
   - Launch the background job worker alongside `http.serve_with` in `main()` via `scope` + `std.sync.Channel` + `std.sync.Shared<std.sync.Mutex<JobStore>>`.
4. **`web/index.html`, `web/app.js`, `web/styles.css`:**
   - Update **Generate Song** to enqueue via `POST /api/jobs/generate`, poll `GET /api/jobs/{id}`, display live stage status + drafted Title/Style/Lyrics as soon as the LLM finishes, keep the DJ deck 100% playable while rendering, auto-attach to running jobs on reload, and offer a **Cancel Render** button.
   - Quietly persist Music & LLM dropdown selections to `/api/settings` so reloads retain chosen models.
5. **Tests (`src/pipeline_tests.blood`, `src/server_tests.blood`):**
   - Test `cancel_id` JSON serialization, `is_valid_job_id`, job store lifecycle/capping, and `/api/jobs*` HTTP routes.

## Acceptance Criteria

- `blood check`, `blood lint`, `blood test`, `blood build -o ./live_ai_dj` all pass with 0 errors and 0 lint warnings.
- `opsec-gate` and `pqc-gate.py` pass with 0 findings.
- During an active generation job, `GET /api/tracks` and `GET /api/tracks/.../audio` (`Range 206`) respond immediately (< 100ms) while the job runs in the background.
- Live Brave verification via `cua-driver mcp` shows both LAN models detected, `Midnight Rhodes Dream` playable in the library, and non-blocking generation working end-to-end.
