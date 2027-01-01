---
branch: feat/music-model-quant-and-size
status: implementing
date: 2027-01-01
---

# Plan: Music Model Nomenclature, Quantization, and Model Size Parsing

- **Date / UTC Hour:** `2027-01-01-08`
- **Branch:** `feat/music-model-quant-and-size`
- **Worktree:** `../local-ai-gen-dj-wt-model-nomenclature`

## Threat Model & Risk Summary
- **Assets:** Accurate model variant identification (`F16` vs `Q8_0`, model file size in GB), Unsloth `/v1/audio/run` routing integrity (never breaking loaded-model dispatch or causing accidental VRAM reloads), backwards compatibility with all existing `metadata.json` tracks, and XSS-safe DOM rendering.
- **Threats / Failure Modes:**
  1. Unsloth Studio `GET /v1/models` omits `quant` and `size_bytes` on loaded `audiocpp` music models and omits other downloaded variants (e.g. `F16` alongside loaded `Q8_0`), causing music dropdowns and saved tracks to drop quantization & size nomenclature.
  2. Additional discovery probes (`/api/inference/audio/model-options`, `/api/models/gguf-variants`, `/api/models/cached-gguf`) timing out or returning 404 on non-Unsloth / busy servers -> must use short timeouts and best-effort non-fatal fallbacks while preserving `/v1/models` results.
  3. Unencoded query parameters or unsafe model IDs in enrichment URLs -> strictly percent-encode `model` / `repo_id` query values and keep bearer auth strictly via `pqc-secrets` in memory.
- **Authority:** Isolated worktree off `origin/main`, Blood + OpSec/PQC/SIM/context-verify gates, PR to `main`, plus atomic backfill of existing F16 tracks on rollout once merged.

## Implementation Summary
1. **`src/model_schemas.blood`:** Add `base_model_repo_id`, `short_model_display_name`, `normalize_model_quant`, `format_model_size_bytes`, and `format_model_nomenclature` for consistent `Name (QUANT · X.Y GB)` parsing and formatting.
2. **`src/tracks.blood`:** Add backwards-compatible defaulted `music_quant`, `music_size_bytes`, `llm_quant`, `llm_size_bytes` on `TrackMetadata` / `NewTrackInput`, update `format_song_text`, enable quant search (`f16`, `q8_0`) in `track_matches_query`, and sort tiebreaks in `compare_tracks`.
3. **`src/unsloth.blood` & `src/jobs.blood` & `src/feedback.blood`:**
   - Extend `DetectedModel` with defaulted `size_bytes` and `size_label`.
   - Enrich `probe_single_instance` (best-effort) using `/api/inference/audio/model-options`, `/api/models/gguf-variants`, and `/api/models/cached-gguf` to discover exact active music quant (`Q8_0`, `F16`), per-variant model size (`size_bytes`), additional downloaded music variants (e.g., `F16 · 10.3 GB` alongside loaded `Q8_0 · 6.8 GB`), and deduplicate identical unloaded `(base_repo, quant)` rows.
   - Propagate `music_quant`, `music_size_bytes`, `llm_quant`, `llm_size_bytes` from request / `models_cache.json` / parser through `PreparedGeneration`, `GenerationJob`, `save_generated_track`, and `LikedSongReference`.
4. **`web/app.js`:** Render `(<QUANT> · <SIZE>)` in parentheses on both Music and LLM dropdowns, Library track cards, Bottom DJ Deck meta, Track Details modal, and Active Job Queue panel, and pass quant/size on Generate & Draft requests.
5. **Tests & DOX:** Add unit & stub HTTP enrichment tests in `src/core_tests.blood` and `src/pipeline_tests.blood`, update `llms.txt` + `.agents/`, and pass all Blood + OpSec/PQC/SIM/context-verify gates.
