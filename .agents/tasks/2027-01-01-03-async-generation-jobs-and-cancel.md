# Task: Non-Blocking Async Generation Jobs, Live Stage Updates & Unsloth Cancel

- **Status:** verifying
- **Branch:** `feat/async-generation-jobs`
- **Plan:** `.agents/plans/2027-01-01-03-async-generation-jobs-and-cancel.md`

## Checklist
- [x] Add `src/jobs.blood` (`GenerationJob`, `JobHub`, process-isolated self-worker `--run-job`, `on_tick` reaping)
- [x] Extend `src/unsloth.blood` with staged helpers, `cancel_id`, and `POST /v1/audio/cancel`
- [x] Wire `JobHub` + `/api/jobs/*` routes in `src/server.blood` and `src/main.blood`
- [x] Update `web/index.html` and `web/app.js` for async job polling, live stages, Cancel Render button, and model selection persistence
- [x] Add unit tests & verify `node --check web/app.js`, `blood check`, `blood lint` (0 findings), `blood test` (19/19), `blood build`, and live binary non-blocking concurrency E2E test (1.0ms `/api/tracks` during active render)
- [ ] Push PR #3, verify green CI, merge to `main`, restart live server, and verify live in Brave via `cua-driver mcp`
