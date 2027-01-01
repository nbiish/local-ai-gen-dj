# Task: Serialized GPU Queue, Preload/Prepare State, Loaded-LLM Tracking & HTTP 409 Handling

- **Status:** done
- **Branch:** `feat/gpu-queue-preload-and-409-handling`
- **Plan:** `.agents/plans/2027-01-01-04-gpu-queue-preload-and-409-handling.md`

## Checklist
- [x] Add `mark_model_loaded_in_cache`, smarter unloaded LLM ranking, and `HTTP 409` status/guidance in `src/unsloth.blood`
- [x] Add `waiting_for_gpu` FIFO serialization & local vs remote cancel handling in `src/jobs.blood`
- [x] Wire `cfg_dir` in `src/main.blood` and `handle_draft` cache update in `src/server.blood`
- [x] Build always-visible Generation Queue panel, 3s live job sync, `Prepare & Queue Next Song` button, and 409 recovery action in `web/`
- [x] Pass local + CI gates on PR #8, merge to `main` (`8ed73a4`), restart singular server (once Track 2 completes), and verify live in Brave
