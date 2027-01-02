# Promo film 2 — "the chase cut"

`gen_dj_promo2.blood.txt` renders `docs/media/local-ai-gen-dj-chase-cut.mp4`: 30 s, 130 BPM, 65 beats.
Stored with a `.txt` suffix so this repo's Blood workspace does not try to compile it (see
`docs/film/gen_dj_promo/README.md`).

What is different from the first film:

- **Punch-in zooms.** Each card group (card + caption) scales about the card centre with a
  quick overshoot and a held push, then eases back before the exit. It is a `LayerTransform`
  scale — never a `CameraRig` zoom, which re-rasterizes text and fails `text_size_step` — and
  the crop at the frame edge is declared with `Stage.bleed_begin` / `bleed_end`.
- **"MADE BY NBIISH" flies at the lens.** One layer per letter, launched a 3/4 beat apart,
  each scaling 1 → 7.5× on a cubic ease-in with growing blur, fading out over the last 25% of
  the flight so nothing cuts at full opacity.
- **Score.** "Nanaboozhoo New Year Chase" (a track the app generated, liked by the operator),
  cut from its peak-energy section at 184.2 s and stretched -0.7% to exactly 130 BPM so every
  cut lands on the beat. Fixed -4.5 dB gain, no dynamic normalization.

Gates: `bloodshot verify gen_dj_promo2` → CLEAN (1800 frames, 0 findings);
`qa --video … --check-audio` → `passed: true` (flash area 8.6% of the 25% limit).

Re-render:

```sh
git clone https://github.com/anomalyco/bloodshot && cd bloodshot && ./scripts/bloodshot setup
mkdir -p assets/pictures/gen_dj_promo2
# four screenshots scaled to 1600 px wide (hero-deck, prompt-filled, track-details, settings-modal) + score.wav
cp <this-dir>/gen_dj_promo2.blood.txt src/examples/flagship/gen_dj_promo2.blood
./scripts/bloodshot verify gen_dj_promo2 && ./scripts/bloodshot render gen_dj_promo2 target/gen_dj_promo2.mp4
```
