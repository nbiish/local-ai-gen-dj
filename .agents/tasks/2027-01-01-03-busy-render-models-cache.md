# Task: Busy-Render Model Discovery Cache & Duration Preset Reattach Sync

- **Status:** verifying
- **Branch:** `fix/models-cache-during-render`
- **Plan:** `.agents/plans/2027-01-01-03-busy-render-models-cache.md`

## Checklist
- [x] Implement `discover_models_with_busy_cache` with URL-matched atomic cache in `src/unsloth.blood`
- [x] Wire `ROUTE_MODELS` through `discover_models_with_busy_cache` in `src/server.blood`
- [x] Show `rendering` status pill & sync duration preset on job reattach in `web/app.js`
- [x] Add unit test in `src/pipeline_tests.blood`
- [ ] Pass local + CI gates, merge PR #5 to `main`, restart singular server, and verify live Brave UI with both generated tracks
