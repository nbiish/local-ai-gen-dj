# Task: Live `/v1/status` Quantization Fix, 250s Duration Preset, and Per-Generation Taste Feedback Info

- **Status:** verifying
- **Branch:** `feat/live-quant-250s-feedback-meta`
- **Plan:** `.agents/plans/2027-01-01-23-live-quant-250s-feedback-meta.md`

## Checklist
- [x] Switch loaded model quantization detection to authoritative `GET /v1/status` (`src/unsloth.blood`)
- [x] Persist `feedback_mode`, `liked_songs_used`, `avoid_cues_used`, and `liked_song_titles` (`src/tracks.blood`, `src/unsloth.blood`, `src/jobs.blood`) including Draft -> Generate handoff
- [x] Add `4:10 (250s)` duration preset and feedback display in Library cards, Track Details modal, and Job Queue (`web/index.html`, `web/app.js`, `web/styles.css`)
- [x] Add regression tests, update `llms.txt` + `.agents/`, run all Blood + live LAN + OpSec/PQC/SIM/CI gates, and open PR
