# Task: Skip Redundant LLM Re-Drafting When Style & Lyrics Are Already Drafted or Populated

- **Status:** done
- **Branch:** `fix/skip-llm-redraft-when-drafted`
- **Plan:** `.agents/plans/2027-01-01-05-skip-llm-redraft-when-drafted.md`

## Checklist
- [x] Add optional `title` / `skip_llm_draft` to `GenerateRequest` and skip LLM re-drafting when Style (+ vocal Lyrics) are already complete (`src/unsloth.blood`)
- [x] Skip `"drafting_llm"` stage label in `src/jobs.blood` when draft inputs + title are already finalized
- [x] Track `state.activeDraft` in `web/app.js`, send `title` + `skip_llm_draft: true` on Generate, show clear Draft button label, and stop `applyJobSnapshot` from overwriting Style/Lyrics inputs
- [x] Add zero-LLM-call regression tests in `src/pipeline_tests.blood` and pass `blood check`, `blood lint`, `blood test`, `node --check`, `opsec-gate`
- [x] Merge green PR #10 onto `main` (`f8dfcee`), prune worktree, swap singular `./live_ai_dj` server cleanly (`sha256: ed2b4c02...`), and verify live (10s Draft -> Edit -> Generate E2E confirmed zero LLM re-draft calls, `used_llm_for_draft=false`, `used_llm_for_title=false`, `title_source="draft"`, edited Style/Lyrics preserved verbatim)
