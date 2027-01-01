# Plan: Full-Length Song Support (195s–600s Timeouts, Duration Presets & Arrangement Scaling)

- **Date:** 2027-01-01 (03 UTC)
- **Branch:** `feat/full-length-song-support`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model

We are protecting the loopback DJ server (`127.0.0.1:8420`), worker processes, and local disk from premature timeouts or oversized memory allocation during full-length (3–10 minute) WAV renders. Worst realistic risk is excessive memory on huge audio payloads or stalled sockets; mitigations are a strict `256 MiB` response byte ceiling (`268_435_456` bytes — safely above a 10-minute 48 kHz stereo PCM WAV at ~115 MiB while preventing unbounded OOM), explicit finite `headers_ms`/`total_ms` timeouts (`30m`/`40m`), and server-side duration clamping to each model schema's `[min_duration_s, max_duration_s]`.

## Changes

1. **`src/unsloth.blood`:**
   - Raise `call_unsloth_audio_run` timeouts (`headers_ms: 1_800_000u64` / 30m, `total_ms: 2_400_000u64` / 40m) and `max_response_bytes` (`268_435_456u64` = 256 MiB) on both audio generation and WAV clip download so full 195s–600s tracks (including queued renders on `parallel_slots: 1`) complete reliably.
2. **`src/model_schemas.blood`:**
   - Add duration-aware arrangement and lyric length guidance in `build_llm_draft_system_prompt` so 120s+ full songs produce complete multi-section arcs (intro, build, drop/chorus, breakdown/bridge, climax, outro).
3. **`web/index.html`, `web/app.js`, `web/styles.css`:**
   - Raise initial duration range slider `max="360"` and add one-click duration preset buttons (`30s`, `60s`, `120s`, `195s`, `240s`) with active state highlighting synced to `#durationRange` and `#durationInput`.
4. **Tests (`src/core_tests.blood`):**
   - Assert duration-aware scaling guidance is present in `build_llm_draft_system_prompt` and `195.0` stays unclamped for `ace_music_v1`.

## Acceptance Criteria

- `node --check web/app.js`, `blood check`, `blood lint` (0 findings), `blood test`, `blood build`, and `opsec-gate` all pass.
- PR #4 passes all GitHub CI checks, merges to `main`, worktree is removed, and the singular `./live_ai_dj` server is restarted on `main`.
- Full live **195-second** generation using the operator's recent New Year's Eve deep trance prompt runs end-to-end via LAN Unsloth (`Muse-Glimmer-1.5-30B-GGUF` + `ACE-Music-V1-Flash-GGUF`), saves a complete ~3:15–3:20 dated WAV + metadata, and appears playable in the Brave `Live Local AI Gen DJ` tab.
