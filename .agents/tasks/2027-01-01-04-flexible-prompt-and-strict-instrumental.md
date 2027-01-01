# Task: Flexible Single-Input Generation, Auto-Resolving Connected LLMs, and Strict Instrumental Enforcement

- **Status:** done
- **Branch:** `fix/flexible-prompt-and-strict-instrumental`
- **Plan:** `.agents/plans/2027-01-01-04-flexible-prompt-and-strict-instrumental.md`

## Checklist
- [x] Harden `discover_models_with_busy_cache` transient-timeout fallback + add connected LLM & music model auto-resolution (`src/unsloth.blood`, `src/jobs.blood`, `src/server.blood`, `src/main.blood`)
- [x] Enforce general-prompt-first / any-single-input LLM completion + strict deterministic instrumental lyric omission (`src/model_schemas.blood`, `src/unsloth.blood`)
- [x] Harden browser dropdown persistence & client-side instrumental enforcement (`web/app.js`, `web/index.html`)
- [x] Add regression tests covering transient cache fallback, auto-resolved LLM/music IDs, single-input modes, and adversarial LLM lyric hallucination under `instrumental: true` (25/25 PASS)
- [x] Pass CI gates on PR #9, merge onto `main` (`61b6369`), prune worktree, restart singular `./live_ai_dj` server, and verify live
