# Promo film source

`gen_dj_promo.blood.txt` is the [bloodshot](https://github.com/anomalyco/bloodshot) film that renders
`docs/media/local-ai-gen-dj-promo.mp4`. It is stored with a `.txt` suffix so this repository's own
Blood workspace (`blood check` / `blood test`) does not try to compile it — bloodshot films target
bloodshot's pinned Blood toolchain and its `FilmHost`, not this project's `v0.0.29`.

`score.wav` is a 30-second track the app generated (48 kHz stereo), used as the film's score with a
fixed -4.5 dB gain to sit under the -1.6 dBTP delivery ceiling.

To render it yourself:

```sh
git clone https://github.com/anomalyco/bloodshot && cd bloodshot
./scripts/bloodshot setup
mkdir -p assets/pictures/gen_dj_promo
# copy the four downscaled screenshots from ../../assets/screenshots/ (1600 px wide) and score.wav
cp <this-dir>/gen_dj_promo.blood.txt src/examples/flagship/gen_dj_promo.blood
./scripts/bloodshot verify gen_dj_promo     # expect: CLEAN
./scripts/bloodshot render gen_dj_promo target/gen_dj_promo.mp4
```

The screenshots referenced by the film (`hero-deck.png`, `prompt-filled.png`, `track-details.png`,
`settings-modal.png`) are the same images shipped in `assets/screenshots/`, scaled to 1600 px wide.
