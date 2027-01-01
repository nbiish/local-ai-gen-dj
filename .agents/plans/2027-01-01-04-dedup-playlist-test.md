# Plan: Deduplicate Repeated Playlist Test Block in `src/pipeline_tests.blood`

- **Date:** 2027-01-01 (04 UTC)
- **Branch:** `fix/dedup-playlist-test`
- **Repository:** `nbiish/local-ai-gen-dj`

## Threat Model
No security surface change — restores clean `blood test` compilation on `main` by removing three accidental duplicate copies of `test "playlist tag sanitization, atomic update_track_tags, legacy metadata decode, and tag filtering"` in `src/pipeline_tests.blood`.

## Changes
- Keep a single copy of `test "playlist tag sanitization, atomic update_track_tags, legacy metadata decode, and tag filtering"` in `src/pipeline_tests.blood`.
- Verify `blood check`, `blood lint` (0 findings), `blood test` (23/23), and `blood build -o ./live_ai_dj`.
