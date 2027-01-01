# Task: Song Export System (Liked Songs, Playlists, and Curated Bundles)

- **Status:** planned
- **Branch:** `feat/song-export-system`
- **Plan:** `.agents/plans/2027-01-01-23-song-export-system.md`

## Checklist
- [ ] Resolve §7 Open Decisions with operator in new chat and cut worktree `../local-ai-gen-dj-wt-export` off `origin/main`
- [ ] Implement `src/exports.blood` + `Settings.export_dir` (`src/config.blood`)
- [ ] Wire `--run-export` (`src/main.blood`) and `/api/exports*` endpoints (`src/server.blood`)
- [ ] Add Export modal, quick playlist export, live preview, and progress/download UI (`web/index.html`, `web/app.js`, `web/styles.css`)
- [ ] Add tests, update `llms.txt`, verify all Blood + OpSec/PQC/SIM/CI gates, and roll out singular `./live_ai_dj`
