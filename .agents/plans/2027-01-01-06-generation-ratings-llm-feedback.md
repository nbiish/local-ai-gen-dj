---
branch: feat/generation-ratings-llm-feedback
status: implementing
date: 2027-01-01
---

# Plan: Generation Ratings (Thumbs Up / Down) and Model-Safe LLM Taste Integration

- **Date / UTC Hour:** `2027-01-01-06`
- **Branch:** `feat/generation-ratings-llm-feedback`
- **Worktree:** `../local-ai-gen-dj-wt-ratings`

## Threat Model & Risk Summary
- **Assets:** Target music model prompt-schema fidelity (Model A's HuggingFace style/lyrics rules never corrupted by Model B's liked songs or avoid cues), strict instrumental lyric-omission guardrail, local GGUF LLM context/VRAM budget, filesystem path containment, and XSS-safe DOM rendering.
- **Threats / Failure Modes:**
  1. Foreign model syntax (e.g., HeartMuLa `topic:[...]`, MiniMax `Genre: ... Vocals: ...`, or mismatched `[verse]`/`[Verse]` casing) leaking from liked Model B tracks into Model A's prompt structure.
  2. Prompt injection via malicious or malformed XML-like closing tags inside stored track metadata (`title`, `style`, `lyrics`, `general_prompt`).
  3. Duplicate negative verbiage (e.g., `"pop"`, `"high pitch"`) repeated across multiple thumbs-down songs bloating the prompt or contradicting liked songs / current user inputs.
  4. Lyrics leaking into strict Instrumental mode from liked or disliked vocal tracks.
  5. Path traversal on rating updates or unsafe DOM injection (`innerHTML`).
- **Authority:** Isolated worktree off `origin/main`, local Blood + OpSec/PQC gates, PR to `main` (never direct edits on `main`).

## Implementation Summary
1. **`src/tracks.blood` & `src/config.blood`:** Backwards-compatible `rating` (`"" | "up" | "down"`) and `like_scope` (`"" | "both" | "style" | "lyrics"`) on `TrackMetadata`, atomic `update_track_rating`, `rating_filter` (`up | down | unrated | not_down`) + global counts on `TrackListResponse`, and `Settings.feedback_mode` (`auto | style | lyrics | off`).
2. **`src/feedback.blood`:** Liked-song selector (playlist-prioritized, capped at 5 tracks, cross-model tagged, angle-bracket sanitized) + shared-key canonical deduplicated CSV avoid-cue queue across disliked tracks' style and (when vocal) lyrics with structural-tag stripping and positive-conflict subtraction.
3. **`src/model_schemas.blood` & `src/unsloth.blood`:** Model-template-safe prompt builders keeping target `MusicModelSchema` authoritative, appending `<liked_songs_reference>` and `<disliked_avoid_hints>` cleanly in both `draft_song_with_llm` and `prepare_song_generation` (while preserving zero LLM calls when `skip_llm_draft` / inputs already complete).
4. **`src/server.blood`:** `POST /api/tracks/{date}/{folder}/rating`, `GET /api/feedback/summary`, and `?rating=` filtering on `GET /api/tracks`.
5. **`web/index.html`, `web/app.js`, `web/styles.css`:** Crisp SVG thumbs-up/down buttons + per-track scope pills (Library cards, Track Details modal, Bottom DJ Deck), Auto-DJ dislike skip (`rating=not_down`), Library Rating filter, and Generation Deck Taste Feedback mode selector + live deduplicated avoid-CSV preview.
6. **Tests & DOX:** Regression tests across `src/core_tests.blood`, `src/pipeline_tests.blood`, `src/server_tests.blood`, `llms.txt` update, and full Blood + OpSec/PQC verification.
