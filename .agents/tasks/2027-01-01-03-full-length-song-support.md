# Task: Full-Length Song Support (195s–600s) & Live 195s Generation Verification

- **Status:** verifying
- **Branch:** `feat/full-length-song-support`
- **Plan:** `.agents/plans/2027-01-01-03-full-length-song-support.md`

## Checklist
- [x] Raise audio render/download timeouts (30m headers / 40m total) and 256 MiB response ceiling in `src/unsloth.blood`
- [x] Add duration-aware arrangement scaling guidance in `src/model_schemas.blood`
- [x] Add 1-click duration preset buttons (`30s`, `60s`, `120s`, `195s`, `240s`) in `web/index.html`, `web/app.js`, `web/styles.css`
- [x] Add unit test in `src/pipeline_tests.blood`
- [ ] Pass CI on PR #4, merge to `main`, remove worktree, restart singular live server on `main`
- [ ] Run full live 195s generation with operator's recent prompt and verify playback-ready track in Brave via `cua-driver mcp`
