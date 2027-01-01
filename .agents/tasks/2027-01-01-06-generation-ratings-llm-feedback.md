# Task: Generation Ratings (Thumbs Up / Down) and Model-Safe LLM Taste Integration

- **Status:** verifying
- **Branch:** `feat/generation-ratings-llm-feedback`
- **Plan:** `.agents/plans/2027-01-01-06-generation-ratings-llm-feedback.md`

## Checklist
- [x] Extend `TrackMetadata`, `TrackFilter`, `TrackListResponse`, atomic `update_track_rating`, and `Settings.feedback_mode` (`src/tracks.blood`, `src/config.blood`)
- [x] Implement `src/feedback.blood` (liked-song selector, cross-model tagging, prompt sanitization, shared-key deduplicated avoid-CSV queue with conflict subtraction)
- [x] Integrate model-template-safe taste blocks in `src/model_schemas.blood` and wire into `draft_song_with_llm` + `prepare_song_generation` (`src/unsloth.blood`)
- [x] Add `POST /api/tracks/{date}/{folder}/rating`, `GET /api/feedback/summary`, and `?rating=` filtering (`src/server.blood`)
- [x] Add thumbs-up/down + scope pills (Library, Modal, DJ Deck), Auto-DJ skip, rating filter, and Generation Deck taste control + live avoid-CSV preview (`web/index.html`, `web/app.js`, `web/styles.css`)
- [x] Add unit + HTTP tests, update `llms.txt`, and verify `blood check && blood lint && blood test && blood build`, `node --check web/app.js`, live ephemeral-port E2E, `opsec-gate`, and `pqc-gate`
