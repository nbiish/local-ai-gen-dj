# Plan: Serialized GPU Generation Queue, Preload/Prepare State, Loaded-LLM Tracking & HTTP 409 Handling

- **Date:** 2027-01-01 (04 UTC)
- **Branch:** `feat/gpu-queue-preload-and-409-handling`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model

We are protecting the LAN/Local Unsloth GPU server from VRAM overload (`HTTP 409` from accidentally loading a 70 GB unloaded LLM alongside already-loaded models) and concurrent audio render contention (`audiocpp_server` `parallel_slots: 1`), while giving the live DJ complete visibility and cancel authority over running and queued jobs. Mitigations: strict FIFO single-flight GPU audio serialization per `music_instance` (jobs prepare/preload via LLM then hold in `waiting_for_gpu` until the active render completes or is cancelled), live loaded-LLM tracking in `models_cache.json` (`0600`, zero secrets), deterministic avoidance of oversized unloaded fallback LLMs, preserved `HTTP 409` status/guidance, and bounded active jobs (`MAX_ACTIVE_JOBS = 4`).

## Changes

1. **`src/unsloth.blood`:**
   - Add `mark_model_loaded_in_cache(cfg_dir, instance, model_id)` so any successful LLM call immediately marks that LLM as `loaded: true` in `models_cache.json` (preventing stale `0 LLM loaded` cache state during active audio renders).
   - Improve unloaded LLM ranking in `compare_detected_models` so cold starts prefer official/smaller `unsloth/` models over arbitrary alphabetically-first giant models (`Hy4.1-flash-GGUF`).
   - Preserve `HTTP 409` status and attach clear VRAM guidance in `call_chat_completion` and `call_unsloth_audio_run`.
2. **`src/jobs.blood`, `src/main.blood`, `src/server.blood`:**
   - Add FIFO GPU queue coordination (`find_blocking_audio_job`) in `execute_job_from_disk`: jobs run Stage 1 (`drafting_llm`) to preload/prepare Title, Style, and Lyrics, then transition to `waiting_for_gpu` if an earlier job is rendering on the same `music_instance`, polling cleanly every 1.5s until the slot opens or the user cancels.
   - Update `cancel_job` to cancel queued/prepared jobs cleanly locally and only invoke Unsloth `POST /v1/audio/cancel` when actively `generating_audio`.
   - Update `handle_draft` and `execute_job_from_disk` to call `mark_model_loaded_in_cache` on successful LLM completions.
3. **`web/index.html`, `web/styles.css`, `web/app.js`:**
   - Add prominent **Active & Queued Generations** status panel at the top of Generation Deck showing active GPU renders, preloaded/queued next tracks (`PREPARED · QUEUED`), and dismissible failed jobs (with 1-click **Switch to Loaded LLM** on HTTP 409).
   - Add continuous lightweight 3s `/api/jobs` sync loop so Brave always shows running/queued jobs even when started externally, auto-refreshes tracks/models on completion, and switches **Generate Song** to **Prepare & Queue Next Song** while a render is in progress.
   - Auto-upgrade unloaded LLM dropdown selections to a `● LOADED` LLM when detected.
4. **Tests (`src/pipeline_tests.blood`, `src/server_tests.blood`):**
   - Test `find_blocking_audio_job` FIFO ordering, `mark_model_loaded_in_cache`, `HTTP 409` status preservation, and unloaded LLM ranking.
