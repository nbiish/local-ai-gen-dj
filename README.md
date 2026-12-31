# Live Local AI Gen DJ (Blood)

A local browser-based AI music generation studio ("live local AI gen DJ") written in [Blood](https://github.com/anomalyco/blood) (`v0.0.29`), built to drive **Local** and/or **LAN Unsloth Studio** instances (including **Both / Split-Host mode**, running the music generation model on one machine and the lyric/style/naming LLM on the other).

## Features

- **Native Blood HTTP Server (`127.0.0.1:8420`)** with AWS-LC TLS client support (`http`, `tls.awslc`, `crypto.awslc`) and strict security headers.
- **Dual Unsloth Connections + Simultaneous Split Mode:**
  - **Local Unsloth** defaults to `http://127.0.0.1:8888` (`unsloth studio` default).
  - **LAN Unsloth** discovers SSH host candidates dynamically at runtime from `~/.ssh/config` (`Host` / `HostName` only — never reads private keys) and suggests port `8888`.
  - Switch between **LAN**, **Local**, or **Both (Split)** in the top bar or Settings to detect loaded models across both machines and assign Music Generation and LLM roles independently.
- **Post-Quantum Secrets Integration (`pqc-secrets`):**
  - Resolves API keys dynamically in server memory via `pqc-secrets` (defaulting to `WINDOWS_UNSLOTH_API_KEY` for LAN, editable per connection, autocomplete from `pqc-secrets list` key names only).
  - Zero plaintext secrets written to disk, logs, or browser responses.
- **Intelligent Loaded Model Detection & HuggingFace Prompt Schemas:**
  - Queries `GET /v1/models` on active instance(s), separates Music and LLM models, floats currently loaded models to the top, and applies researched HuggingFace prompt templates & deterministic lyric normalizers for:
    - `ACE-Music-V1-Flash` (`ACE-Music/ACE-Music-V1-Flash`)
    - `ACE-Step 1.5` (`ACE-Step/Ace-Step1.5`)
    - `MiniMax-Music3` (`MiniMaxAI/MiniMax-Music3`)
    - `YuE2-3B` (`m-a-p/YuE2-3B`)
    - `HeartMuLa` (`HeartMuLa/HeartMuLa-oss-3B`)
    - `Stable-Audio-3` (Small Music / Medium / Small SFX)
    - `MiDashengLM-Gen` (`mispeech/midashenglm-gen`)
    - `ControlFoley` (`YJX-Xiaomi/ControlFoley`)
- **Three Flexible Generation Inputs:**
  - **General Song Input** (LLM expands into schema-compliant Style + Lyrics using the context of all inputs)
  - **Style** (sonic caption/tags — filling Style alone produces a non-lyric instrumental track)
  - **Lyrics** (optional structured lyrics — leave blank or toggle **Instrumental / Non-Lyric**)
  - Click **Generate Song** with any subset of inputs filled, or **Draft Style & Lyrics (LLM)** to preview and edit first.
- **Dated Organized Outputs, LLM Song Naming, Playback & Sorting:**
  - Saves each generation to `outputs/YYYY-MM-DD/YYYYMMDD-HHMMSS_<slug>/` containing `<slug>.wav`, `metadata.json`, and `song.txt`.
  - In-browser Live DJ playback deck with HTTP Range seeking, Auto-DJ queue playback, track inspector modal, date folder filter, search, and sorting dropdown (`Newest First`, `Oldest First`, `Title A → Z`, `Title Z → A`, `Longest First`, `Shortest First`, `Music Model`).

## Prerequisites

- [Blood `v0.0.29`](https://github.com/anomalyco/blood/releases/tag/v0.0.29) on `PATH` (or `$HOME/.local/blood/blood`)
- `pqc-secrets` installed and unlocked with your Unsloth key (e.g., `WINDOWS_UNSLOTH_API_KEY`)
- Unsloth Studio running locally (`unsloth studio`) and/or exposed on your LAN machine (`Settings → Network → Local Network access` on port `8888`)

## Build, Test & Run

```sh
blood check
blood lint
blood test
blood build -o ./live_ai_dj
./live_ai_dj
```

Open `http://127.0.0.1:8420` in your browser.

Optional environment variables:

- `DJ_PORT` — loopback port (default `8420`)
- `DJ_CONFIG_DIR` — non-secret settings directory (default `.local-ai-gen-dj`)
- `DJ_WEB_DIR` — path to `web/` static UI assets (default `web`)
- `PQC_SECRETS_BIN` — explicit path to `pqc-secrets` launcher
