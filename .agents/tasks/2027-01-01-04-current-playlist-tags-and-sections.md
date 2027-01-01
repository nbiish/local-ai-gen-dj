# Task: `current_playlist` Auto-DJ Queue, Per-Song Playlist Tags & Lyrics `+ Section` Menu

- **Status:** verifying
- **Branch:** `feat/current-playlist-tags-and-sections`
- **Plan:** `.agents/plans/2027-01-01-04-current-playlist-tags-and-sections.md`

## Checklist
- [x] Add `current_playlist` to `Settings` & validation in `src/config.blood`
- [x] Add `tags` to `TrackMetadata`, `TrackListResponse`, `TrackFilter`, atomic `update_track_tags`, and `POST /api/tracks/{date}/{folder}/tags`
- [x] Add `sections: Vec<str>` per HuggingFace model in `src/model_schemas.blood` + custom verbiage preservation in LLM prompt + contributor PR guide in `README.md`
- [x] Build decoupled `current_playlist` Auto-DJ queue + bottom deck selector + inline per-song playlist tagging + model-driven `+ Section` popover in `web/`
- [ ] Pass local + CI gates on PR #6, merge to `main`, restart singular server, verify live in Brave, and run Midnight Rhodes Dream NYE full-length vocal + instrumental showcase generations
