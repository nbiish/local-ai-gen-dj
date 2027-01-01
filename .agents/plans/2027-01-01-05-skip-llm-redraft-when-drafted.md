# Plan: Skip Redundant LLM Re-Drafting When Style & Lyrics Are Already Drafted or Populated

- **Date / UTC Hour:** `2027-01-01-05`
- **Branch:** `fix/skip-llm-redraft-when-drafted`
- **Worktree:** `../local-ai-gen-dj-wt-skip-redraft`

## Threat Model & Risk Summary
- **Asset:** User-reviewed/edited song Style, Lyrics, and Title from the **Draft Style & Lyrics (LLM)** workflow, LAN GPU/LLM responsiveness, and active audio renders.
- **Threat / Failure Mode:**
  1. When a user enters **1. General Song Input**, clicks **Draft Style & Lyrics (LLM)**, inspects/edits **2. Style** and **3. Lyrics**, and clicks **Generate / Prepare & Queue Next Song**, the backend saw `!general_prompt.is_empty()` and re-ran the LLM — wasting ~30s of GPU/LLM compute AND silently overwriting the user's edited Style & Lyrics.
  2. Background `applyJobSnapshot()` previously overwrote `styleInput` and `lyricsInput` during blind General-Prompt generations, polluting boxes 2 & 3 when queuing a second blind General-Prompt song.
- **Authority:** Edits strictly inside isolated worktree, local Blood + OpSec gates, PR to `main`, swap singular `./live_ai_dj` server cleanly without disrupting live audio stream or active renders.

## Changes
1. **Backend (`src/unsloth.blood`, `src/jobs.blood`):**
   - Extend `GenerateRequest` with optional backwards-compatible `pub title: str = ""` and `pub skip_llm_draft: bool = false`.
   - Update `prepare_song_generation`:
     - Compute `inputs_already_complete = !style_in.is_empty() && (effective_instrumental || !lyrics_in.is_empty())`.
     - Set `needs_llm_draft = !inputs_already_complete` so blind General Prompt ONLY (`style` and/or vocal `lyrics` blank) runs the LLM, while already-drafted/populated Style & Lyrics (even with `general_prompt` still present for metadata) are **never** overwritten by re-running LLM drafting.
     - If `!needs_llm_draft` and `!req.title.trim().is_empty()` (provided by `/api/draft`), skip the title LLM call as well (zero LLM HTTP requests on Generate!).
   - Update `build_queued_job_record` and `execute_job_from_disk` (`src/jobs.blood`) so jobs with pre-drafted Style, Lyrics & Title skip the `"drafting_llm"` stage label completely and transition directly to `"waiting_for_gpu"` / `"generating_audio"`.
2. **Frontend (`web/app.js`):**
   - Track `state.activeDraft` when `/api/draft` succeeds (`title`, `llmModel`, `llmInstance`, `instrumental`), and clear it when `generalPromptInput` is edited or `Clear` is clicked.
   - When clicking **Generate / Queue**, if `state.activeDraft` is active and required fields are populated, pass `title: state.activeDraft.title` and `skip_llm_draft: true`, and update button labels (`Generate from Draft` / `Queue Drafted Song`) so the active mode is unmistakable.
   - Stop `applyJobSnapshot()` from silently overwriting `styleInput` and `lyricsInput` during blind background generations so users can immediately queue subsequent blind General-Prompt songs cleanly.
3. **Tests (`src/pipeline_tests.blood`):**
   - Prove with an empty `http.ClientStubConfig {}` (zero LLM routes!) that Generate after Draft (vocal AND instrumental, with `general_prompt` still set and user edits to Style/Lyrics) makes **zero** LLM requests and preserves user-edited Style, Lyrics, and Title verbatim.
   - Prove that blind General Prompt ONLY (`style: ""`, `lyrics: ""`) still runs the LLM to draft Style, Lyrics, and Title.
