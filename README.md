<div align="center">

<img src="assets/screenshots/hero-deck.png" alt="Live Local AI Gen DJ — the Generation Deck, model selectors, and the Live DJ Deck" width="100%"/>

# Live Local AI Gen DJ

**A local, browser-based AI music generation studio written in [Blood](https://github.com/anomalyco/blood).**

Type a prompt. A local LLM drafts the style and lyrics. A local music model renders the track. Thumbs up or down teaches the next song what you like. Everything runs on your own machines — nothing leaves your network, and no API key ever touches disk.

`Blood v0.0.29` · Unsloth Studio · Post-quantum secrets · Loopback-only server

[Features](#features) · [The 60-second tour](#the-60-second-tour) · [Why Blood](#why-blood) · [Quickstart](#quickstart) · [Add a music model](#contributing-a-new-huggingface-music-model-schema) · [License](#license)

</div>

<div align="center">
  <hr width="50%">
  <h3>Support This Project</h3>
  <table style="border: none; border-collapse: collapse;">
    <tr style="border: none;">
      <td align="center" style="border: none; vertical-align: middle; padding: 20px;">
        <h4>Stripe</h4>
        <img src="assets/qr-stripe-donation.png" alt="Scan to donate" width="180"/>
        <p><a href="https://raw.githubusercontent.com/nbiish/license-for-all-works/8e9b73b269add9161dc04bbdd79f818c40fca14e/qr-stripe-donation.png">Donate via Stripe</a></p>
      </td>
      <td align="center" style="border: none; vertical-align: middle; padding: 20px;">
        <a href="https://www.buymeacoffee.com/nbiish">
          <img src="assets/buy-me-a-coffee.svg" alt="Buy me a coffee" />
        </a>
      </td>
    </tr>
  </table>
  <hr width="50%">
</div>

## The 60-second tour

[![Live Local AI Gen DJ — 30-second promo, scored by a track the app generated](docs/media/promo-contact-sheet.png)](docs/media/local-ai-gen-dj-promo.mp4)

**Watch the 30-second promo** (1080p, with sound). Every screenshot in it is the real UI; the soundtrack is a track the app generated itself. The film was cut in [bloodshot](https://github.com/anomalyco/bloodshot), Anomaly's Blood-written film studio — the source lives in [`docs/film/gen_dj_promo/`](./docs/film/gen_dj_promo/).

**The chase cut** — a second 30-second promo with beat-synced punch-in zooms on each card and a "MADE BY NBIISH" title that flies at the lens letter by letter, scored by a different app-generated track. Source in [`docs/film/gen_dj_promo2/`](./docs/film/gen_dj_promo2/).

[![Live Local AI Gen DJ — the chase cut: zoom punches and a fly-at-the-lens title](docs/media/promo-chase-cut-contact-sheet.png)](docs/media/local-ai-gen-dj-chase-cut.mp4)

<table>
<tr>
<td width="50%"><img src="assets/screenshots/prompt-filled.png" alt="A filled Generation Deck: General Song Input, Style, Lyrics, model selectors, and the populated Library"/><br/><sub><b>1 · Prompt.</b> Plain words, a style caption, structured lyrics, or any mix. The LLM expands the General input into schema-compliant Style + Lyrics.</sub></td>
<td width="50%"><img src="assets/screenshots/track-details.png" alt="The Track Details dialog: title, playlist tags, rating, prompt, and lyrics"/><br/><sub><b>2 · Rate.</b> Every finished track keeps its prompt and lyrics. Tag it into a playlist and give it a thumbs up or down — the rating feeds the next draft.</sub></td>
</tr>
<tr>
<td width="50%"><img src="assets/screenshots/settings-modal.png" alt="The Settings dialog: connection mode, LAN and Local Unsloth URLs, pqc-secrets variable names, and split-host routing"/><br/><sub><b>3 · Split across machines.</b> Point Music Generation at the LAN box with the GPU and the LLM at your local machine, or the reverse. Keys are resolved in memory by <code>pqc-secrets</code> — only the variable name is ever shown.</sub></td>
<td width="50%"><img src="assets/screenshots/hero-deck.png" alt="The full deck: LAN / Local / Both toggle, Detect Models, Generation Deck, HuggingFace Prompt Schema card, and the Live DJ Deck"/><br/><sub><b>4 · Let it DJ.</b> The bottom Live DJ Deck keeps playing whatever you drop into <code>Current Playlist</code>, independently of the Library filter you are tagging in.</sub></td>
</tr>
</table>

## Features

- **Native Blood HTTP server** on `127.0.0.1:8420` — AWS-LC TLS client support (`http`, `tls.awslc`, `crypto.awslc`), strict security headers (`Content-Security-Policy: default-src 'self'`), loopback only.
- **Local, LAN, or Both (Split-Host).** Drive one Unsloth Studio instance or two: music model on the LAN machine, LLM on your laptop, or the other way round. LAN hosts are discovered from `~/.ssh/config` (`Host`/`HostName` only — private keys are never read).
- **Post-quantum secrets (`pqc-secrets`).** API keys are resolved in server memory at request time. Zero plaintext secrets written to disk, logs, or browser responses.
- **Loaded-model detection + researched HuggingFace prompt schemas.** Queries `GET /v1/models` on every active instance, separates Music from LLM models, floats the loaded ones to the top, and applies a researched prompt template and a deterministic lyric normalizer for each:
  - `ACE-Music-V1-Flash` · `ACE-Step 1.5` · `MiniMax-Music3` · `YuE2-3B` · `HeartMuLa` · `Stable-Audio-3` (Small Music / Medium / Small SFX) · `MiDashengLM-Gen` · `ControlFoley` · generic fallback
- **Three inputs, any subset.** *General Song Input* (the LLM expands it), *Style* (a caption alone yields an instrumental), *Lyrics* (with a **`+ Section`** picker populated from the selected model's schema). **Draft Style & Lyrics** previews before you spend a render.
- **Serialized LLM & GPU queue.** Queue up to eight songs; one LLM call and one GPU render run at a time per instance, with live three-stage progress, per-job cancel, and crash/orphan recovery.
- **Dated outputs, playlist tags, and an independent Auto-DJ.** Each render lands in `outputs/YYYY-MM-DD/YYYYMMDD-HHMMSS_<slug>/` with the WAV, `metadata.json`, and `song.txt`. Tag tracks into playlists; the Live DJ Deck plays `Current Playlist` with HTTP `Range 206` seeking while you keep organising.
- **Taste feedback that compounds.** Thumbs up/down on any track is folded into the next LLM draft (plus an avoid-CSV of what to steer away from), in `auto`, `manual`, or `off` mode.

## Why Blood

[Blood](https://github.com/anomalyco/blood) is a new self-hosting systems language from the Anomaly team that compiles to native code and WASM, with no garbage collector and typed effects — the whole server, the job queue, the model-schema engine, and the test suite here are Blood (`src/*.blood`, built with `blood build`).

What that bought this project:

| | |
|---|---|
| **One binary, no runtime** | `blood build -o ./live_ai_dj` produces a native `live_ai_dj` you run with no interpreter, no VM, no dependencies to pin. |
| **Effects in the type** | Every fallible call declares `needs` / `fails`. The compiler refuses a function that touches the filesystem, the clock, or a secret without holding the capability — the secrets boundary in [`src/unsloth.blood`](./src/unsloth.blood) is enforced, not conventional. |
| **Tests are code** | `blood test` runs the pipeline, server, and schema tests (33 at the time of writing) against the same modules that ship. |
| **Fast iteration** | `blood check && blood lint && blood test` is the whole gate; a full build takes seconds. |

Blood is days old and moving fast; this project tracks the current release and pins the version it builds against.

## Quickstart

### Prerequisites

- [Blood `v0.0.29`](https://github.com/anomalyco/blood/releases/tag/v0.0.29) on `PATH` (or `$HOME/.local/blood/blood`)
- [`pqc-secrets`](https://github.com/nbiish/pqc-secrets) installed and unlocked with your Unsloth key (e.g. `WINDOWS_UNSLOTH_API_KEY`)
- [Unsloth Studio](https://github.com/unslothai/unsloth) running locally (`unsloth studio`) and/or exposed on a LAN machine (`Settings → Network → Local Network access`, port `8888`)

### Build, test, run

```sh
blood check
blood lint
blood test
blood build -o ./live_ai_dj
./live_ai_dj
```

Open `http://127.0.0.1:8420`.

1. **Settings →** pick *Local*, *LAN*, or *Both (Split)*, confirm the URLs, and choose which machine runs Music Generation and which runs the LLM.
2. **Detect Models** — loaded models float to the top; pick a music model and an LLM.
3. Type a General Song Input (or a Style, or Lyrics), press **Draft Style & Lyrics** to preview, then **Generate Song**.
4. Tag finished tracks into `Current Playlist` and let the Live DJ Deck run.

### Environment variables

- `DJ_PORT` — loopback port (default `8420`)
- `DJ_CONFIG_DIR` — non-secret settings directory (default `.local-ai-gen-dj`)
- `DJ_WEB_DIR` — path to `web/` static UI assets (default `web`)
- `PQC_SECRETS_BIN` — explicit path to the `pqc-secrets` launcher

### Security posture

- The server binds `127.0.0.1` only; the LAN peer is an Unsloth instance you already trust, reached over your own network.
- Secrets come from `pqc-secrets` in memory at runtime. Settings store the **variable name**, never the value. Nothing secret reaches disk, logs, or the browser.
- Static assets are served with `Content-Security-Policy: default-src 'self'; script-src 'self'` and `X-Content-Type-Options: nosniff`.
- SSH host discovery reads `Host`/`HostName` lines only; private keys are never opened.

## Contributing a new HuggingFace music model schema

Programmer DJs can add support for any new HuggingFace music model in a single file, [`src/model_schemas.blood`](./src/model_schemas.blood):

1. Add a `MusicModelSchema` entry to `all_music_schemas()` with the model's HuggingFace `hf_reference`, `style_format_guide`, `lyrics_format_guide`, `sections` array, `section_case`, `lyrics_policy`, `instrumental_policy`, and duration bounds.
2. Add the model ID match in `schema_for_model()` and `classify_unsloth_model()`.
3. Run `blood check && blood lint && blood test` and open a PR.

Selecting the new model in the browser dropdown automatically updates the Schema Inspector, the `+ Section` Lyrics menu, the LLM drafting system prompt, the deterministic lyric normalizer, and the duration slider bounds — no frontend changes required.

## Repo tour

```
src/main.blood            entry point; config, banner, server bootstrap
src/server.blood          HTTP routes (health, settings, models, draft, jobs, tracks, feedback)
src/unsloth.blood         Unsloth client, prompt schemas, LLM drafting, lyric normalizers
src/jobs.blood            serialized LLM + GPU queue, cancel, orphan recovery
src/pipeline_tests.blood  end-to-end generation tests
web/                      the single-page UI (index.html, app.js, styles.css)
docs/film/gen_dj_promo/   the bloodshot source for the promo film + its score
docs/media/               the rendered promo and contact sheet
```

## License

Copyright © 2026 ᓂᐲᔥ ᐙᐸᓂᒥᑮ-ᑭᓇᐙᐸᑭᓯ (Nbiish Waabanimikii-Kinawaabakizi), also known legally as JUSTIN PAUL KENWABIKISE, professionally documented as Nbiish-Justin Paul Kenwabikise, Anishinaabek Dodem (Anishinaabe Clan): Animikii (Thunder), a descendant of Chief ᑭᓇᐙᐸᑭᓯ (Kinawaabakizi) of the Beaver Island Band, and an enrolled member of the sovereign Grand Traverse Band of Ottawa and Chippewa Indians. This work embodies Traditional Knowledge and Traditional Cultural Expressions. All rights reserved.

This work is licensed under the **Comprehensive Restricted Use License for Indigenous Creations with Tribal Sovereignty, Data Sovereignty, and Wealth Reclamation Protections** — see [`LICENSE`](./LICENSE). A deployable community tier, the [Open Fair-Share License](./LICENSE-OPEN-FAIR-SHARE.md), is free at or below $50,000/year revenue from products using the Work. Contributions are governed by [`CONTRIBUTING.md`](./CONTRIBUTING.md) (CLA) or [`CONTRIBUTING-OPEN.md`](./CONTRIBUTING-OPEN.md) (OCA, DCO sign-off). See [`Terms-of-Service.md`](./Terms-of-Service.md) and [`Privacy-Policy.md`](./Privacy-Policy.md).

### Cite this work

```bibtex
@misc{local-ai-gen-dj2026,
  author/creator/steward = {ᓂᐲᔥ ᐙᐸᓂᒥᑮ-ᑭᓇᐙᐸᑭᓯ (Nbiish Waabanimikii-Kinawaabakizi), also known legally as JUSTIN PAUL KENWABIKISE, professionally documented as Nbiish-Justin Paul Kenwabikise, Anishinaabek Dodem (Anishinaabe Clan): Animikii (Thunder), descendant of Chief ᑭᓇᐙᐸᑭᓯ (Kinwaabakizi) of the Beaver Island Band and enrolled member of the sovereign Grand Traverse Band of Ottawa and Chippewa Indians},
  title/description = {local-ai-gen-dj},
  type_of_work = {Indigenous digital creation/software incorporating traditional knowledge and cultural expressions},
  year = {2026},
  publisher/source/event = {GitHub repository under tribal sovereignty protections},
  howpublished = {\url{https://github.com/nbiish/local-ai-gen-dj}},
  note = {Authored and stewarded by ᓂᐲᔥ ᐙᐸᓂᒥᑮ-ᑭᓇᐙᐸᑭᓯ (Nbiish Waabanimikii-Kinawaabakizi), also known legally as JUSTIN PAUL KENWABIKISE, professionally documented as Nbiish-Justin Paul Kenwabikise, Anishinaabek Dodem (Anishinaabe Clan): Animikii (Thunder), descendant of Chief ᑭᓇᐙᐸᑭᓯ (Kinwaabakizi) of the Beaver Island Band and enrolled member of the sovereign Grand Traverse Band of Ottawa and Chippewa Indians. This work embodies Indigenous intellectual property, traditional knowledge systems (TK), traditional cultural expressions (TCEs), and associated data protected under tribal law, federal Indian law, treaty rights, Indigenous Data Sovereignty principles, and international indigenous rights frameworks including UNDRIP. All usage, benefit-sharing, and data governance are governed by the COMPREHENSIVE RESTRICTED USE LICENSE FOR INDIGENOUS CREATIONS WITH TRIBAL SOVEREIGNTY, DATA SOVEREIGNTY, AND WEALTH RECLAMATION PROTECTIONS.}
}
```
