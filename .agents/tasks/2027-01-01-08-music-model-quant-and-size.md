# Task: Music Model Nomenclature, Quantization, and Model Size Parsing

- **Status:** done
- **Branch:** `feat/music-model-quant-and-size`
- **Plan:** `.agents/plans/2027-01-01-08-music-model-quant-and-size.md`

## Checklist
- [x] Add model nomenclature, quant parser, repo-ID stripper, and GB size formatter (`src/model_schemas.blood`) + `TrackMetadata` quant/size fields (`src/tracks.blood`)
- [x] Enrich Unsloth model discovery (`src/unsloth.blood`) via `/api/inference/audio/model-options`, `/api/models/gguf-variants`, and `/api/models/cached-gguf` + deduplication and pipeline propagation
- [x] Propagate quant/size through `src/jobs.blood` and `src/feedback.blood`
- [x] Update `web/app.js` dropdowns, library cards, DJ deck, modal, and job queue to show `(QUANT · SIZE)` nomenclature
- [x] Add tests, update `llms.txt` + `.agents/`, verify all gates (32/32 tests, 0 lint, 8/8 CI), merge PR #13 (`e811d99`), rebuild/swap singular `./live_ai_dj` (`sha256: 083f2def...`, PID 29678), backfill 18 `F16` + 9 `Q8_0` tracks, and verify live dropdown nomenclature
