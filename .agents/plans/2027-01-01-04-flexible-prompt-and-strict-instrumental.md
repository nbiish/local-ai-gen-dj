# Plan: Flexible Single-Input Generation, Auto-Resolving Connected LLMs, and Strict Instrumental Enforcement

- **Date / UTC Hour:** `2027-01-01-04`
- **Branch:** `fix/flexible-prompt-and-strict-instrumental`
- **Worktree:** `../local-ai-gen-dj-wt-flexible-prompt`

## Threat Model & Risk Summary
- **Asset:** Live Local AI Gen DJ generation pipeline, Unsloth Studio model routing, user prompts/lyrics integrity, and active live-stream audio playback.
- **Threats / Failure Modes:**
  1. Transient `GET /v1/models` header timeouts on LAN Unsloth clearing cached models and resetting browser dropdowns to `(None)` / `[Profile]`, causing single-input General Prompt generations to fail with a false `"General Prompt / missing Style requires an LLM model"` error even when an LLM is configured/available.
  2. Prompt ambiguity or LLM hallucination leaking unwanted sung lyrics into the music generation model when the user toggled **Instrumental / Non-Lyric** ON (even if the General Song Input alludes to lyrics or words).
  3. Any regression to strict security boundaries (SSRF validation, pqc-secrets redaction, path containment, `textContent`-only DOM rendering, zero secret leaks).
- **Authority:** Read-only live diagnostics, edits strictly inside the new worktree, local Blood + OpSec verification, PR to `main` (operator already approved continuous progressive merges onto `main` + singular running server).

## Root Causes Verified
1. `discover_models_with_busy_cache` (`src/unsloth.blood`) only used `models_cache.json` while a job had status `generating_audio`. A transient `TimeoutPhase.Header` right after a job completed returned empty model lists, which caused `web/app.js` `populateModelDropdowns()` to reset Music to `[Profile] ACE-Music V1 Flash` and LLM to `(None)`.
2. `prepare_song_generation` and `draft_song_with_llm` (`src/unsloth.blood`) did not auto-resolve a connected/configured LLM or real Unsloth music model from `models_cache.json` / live `/v1/models` when `req.llm_model` and `settings.selected_llm_model` were empty.
3. Single-input Style-only generation (`style` filled, `general_prompt` & `lyrics` blank, `instrumental = false`) forced `effective_instrumental = true` instead of letting a connected LLM fill in the missing lyrics based on context.
4. `build_audio_run_json` (`src/unsloth.blood`) and `normalize_lyrics_for_schema` (`src/model_schemas.blood`) still serialized `"lyrics": "[Instrumental]"` on toggle-capable music models (`ACE-Music-V1-Flash`, `ACE-Step 1.5`, `YuE2`, `Generic`) and did not provide a wire-level deterministic drop of any LLM/caller lyrics when `instrumental == true`.

## Implementation Plan
1. **`src/model_schemas.blood`:**
   - Strengthen `build_llm_draft_system_prompt` and `build_llm_user_message`:
     - Prioritize `<general_prompt>` (which may describe style, mood, instruments, and/or lyric themes) and support any single input (`general_prompt`, `style`, or `lyrics`) filling in the rest for the selected HuggingFace music model schema.
     - In strict instrumental mode (`instrumental == true`), instruct the LLM to ignore any vocal/lyric cues in `<general_prompt>`, omit vocal descriptors from `style`, set `lyrics` to `""`, and omit `<lyrics_input>` content in the user message.
   - Update `normalize_lyrics_for_schema(schema, raw_lyrics, instrumental)`:
     - When `instrumental == true`: return `""` for `lyrics_policy == "unused"` AND for `instrumental_policy == "toggle"` models (strictly zero lyrics), and return ONLY deterministic `schema.instrumental_lyrics` tags for `lyrics_policy == "required"` / `instrumental_policy == "never"` models (`MiniMax-Music3`, `HeartMuLa`), discarding 100% of caller/LLM lyrics.
2. **`src/unsloth.blood`, `src/jobs.blood`, `src/server.blood`, `src/main.blood`:**
   - Update `discover_models_with_busy_cache` to also serve URL-matched `models_cache.json` gracefully on transient non-auth probe timeouts (preserving reachable models + informative hint instead of returning empty lists).
   - Add `resolve_connected_llm_model(cfg_dir, settings, req_llm_model, req_llm_instance)` and `resolve_connected_music_model(cfg_dir, settings, req_music_model, req_music_instance)` (checks request -> saved settings -> URL-matched `models_cache.json` -> live `discover_models(settings)`), and wire `cfg_dir` into `prepare_song_generation_with_cfg`, `draft_song_with_llm_with_cfg`, `execute_job_from_disk`, `handle_draft`, `handle_generate`, and `LiveJobHub.submit_generate`.
   - Update `prepare_song_generation_with_cfg`:
     - Support any 1 of the 3 inputs (prioritizing `general_prompt`, plus `style`-only or `lyrics`-only or all-blank) with the connected LLM filling in missing fields.
     - Respect `req.instrumental` explicitly: if `req.instrumental == false` and an LLM is connected, even Style-only drafts lyrics/title; if no LLM exists at all and Style is provided, gracefully fall back to instrumental instead of failing.
     - Hard-discard any LLM-hallucinated or user-entered lyrics whenever `effective_instrumental == true`.
   - Harden `build_audio_run_json`:
     - When `params.instrumental == true`, NEVER emit `"lyrics"` for `instrumental_policy == "toggle"` or `lyrics_policy == "unused"` models (emit `"instrumental": true` only), even if `params.lyrics` is non-empty! For `lyrics_policy == "required"` (`MiniMax-Music3` / `HeartMuLa`), emit ONLY `schema.instrumental_lyrics`, never caller/LLM text.
3. **`web/app.js` & `web/index.html`:**
   - Preserve valid previous Music/LLM dropdown selections across transient empty discovery responses so dropdowns never silently reset to `(None)` or `[Profile]`.
   - Auto-persist recommended detected Music/LLM models when `settings.selected_*` is empty.
   - Enforce strict instrumental handling client-side too (send `lyrics: ""` and clear Lyrics input on draft/job apply when `instrumental` is checked).
   - Clarify deck subtitle and Instrumental toggle hint to match the exact contract.
4. **Tests & Verification:**
   - Update and expand `src/core_tests.blood`, `src/pipeline_tests.blood`, and `src/server_tests.blood` to cover:
     - Transient `/v1/models` failure falling back to URL-matched `models_cache.json`.
     - Auto-resolving connected LLM & real music model from cache/discovery when request omits `llm_model` or sends a schema profile ID.
     - General-prompt-only (vocal & instrumental), Style-only (vocal with LLM & instrumental without LLM), Lyrics-only (vocal & instrumental).
     - Adversarial LLM hallucinating lyrics when `instrumental: true` -> deterministic code strips lyrics and `build_audio_run_json` omits `"lyrics"` completely on `ACE-Music-V1-Flash` / `YuE2` and substitutes only non-vocal tags on `MiniMax-Music3`.
   - Run `blood check`, `blood lint`, `blood test`, `opsec-gate`, push PR, wait for green CI, merge to `main`, remove worktree, rebuild & restart singular `./live_ai_dj` server, and verify live via API read-back without disrupting Nbiish's active live-stream playback.
