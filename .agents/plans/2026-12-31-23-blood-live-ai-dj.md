---
plan_format: ainish/plan/v1
slug: blood-live-ai-dj
date: 2026-12-31
status: done
branch: feat/blood-live-ai-dj
worktree: ../local-ai-gen-dj-wt-blood-dj
task_record: .agents/tasks/2026-12-31-23-blood-live-ai-dj.md
operator: user
---

# Plan: Live Local AI Gen DJ in Blood

## 1. Problem

The repository has no application code yet. The operator needs a local browser-based "live local AI gen DJ" web application written in the Blood programming language (`anomalyco/blood`, v0.0.29) that connects to Local and/or LAN Unsloth Studio instances (and supports running both simultaneously so one machine can host the music model while the other hosts the LLM), loads API keys dynamically in memory via `pqc-secrets` (defaulting to `WINDOWS_UNSLOTH_API_KEY` for LAN while allowing editable variable names), intelligently detects loaded music and LLM models, applies researched HuggingFace prompt schemas per music model, handles any combination of Lyrics / Style / General Song Input (including non-lyric instrumental tracks), names songs via the loaded LLM, saves dated organized outputs, and provides in-browser audio playback with sorting controls.

## 2. Anchor Facts

- Blood `v0.0.29` (macOS arm64) verified via SHA-256 and installed; first-party `http` and `tls.awslc`/`crypto.awslc` (or `tls.Disabled`) packages are available — established from `blood --version` and `blood pkg search`.
- `pqc-secrets store --json` and `pqc-secrets list` work on this machine and confirm `WINDOWS_UNSLOTH_API_KEY` exists in the PQC bundle — established from `pqc-secrets store --json`.
- Local Unsloth Studio defaults to `http://127.0.0.1:8888` (`--host 127.0.0.1 --port 8888`) — established from `unsloth studio --help`.
- SSH config (`~/.ssh/config`) provides LAN Windows host aliases (discovered dynamically at runtime without hardcoding private IPs), where Unsloth Studio runs on port `8888` — established from `~/.ssh/config` and SSH inspection.
- Unsloth Studio exposes `GET /v1/models` (`loaded`, `task`, `audio_workflows`, `quant`, `status.value`), `POST /v1/chat/completions`, and `POST /v1/audio/run` (`workflow: "music"`, `mode: "song"|"sfx"`, `text`, `lyrics`, `instrumental`, `duration_s`, `seed`) returning `{ clips: [{ id, url, sample_rate, duration_s, seed }], audio? }` — established from `unslothai/unsloth` `studio/backend/models/inference.py`, `studio/backend/core/inference/audio_cpp_models.py`, and live `/v1/models` response.
- Unsloth Studio supports 7 core music model families: `ACE-Music-V1-Flash`, `ACE-Step 1.5`, `MiniMax-Music3`, `YuE2-3B`, `HeartMuLa`, `Stable-Audio-3` (Small Music / Medium / Small SFX), `MiDashengLM-Gen`, and `ControlFoley` — established from `studio/frontend/src/features/audio/audio-cpp-catalog.ts` and `audio_cpp_models.py`.
- Repository `opsec-gate` enforces 29 rules including zero local filesystem paths, zero private LAN IPv4s, zero secrets, and zero classical crypto primitives — established from `.github/scripts/opsec/opsec-rules.json`.

## 3. Plan

### Goals

- Build a native Blood HTTP server (`live_ai_dj`) bound to `127.0.0.1:8420` (configurable) serving an interactive browser DJ studio UI and JSON/audio APIs.
- Auto-discover Local Unsloth default (`http://127.0.0.1:8888`) and LAN SSH host candidates from `~/.ssh/config` at runtime (zero hardcoded private IPs in source), exposing both connections in Settings with `LAN`, `Local`, and `Both (Split)` connection modes so users can run both machines simultaneously (music on one, LLM on the other).
- Pull API keys dynamically at runtime in memory via `pqc-secrets` with editable variable names (defaulting to `WINDOWS_UNSLOTH_API_KEY` for LAN, editable/optional for Local) and safe key-name listing from `pqc-secrets list`.
- Intelligently detect loaded and available Music and LLM models across Local and/or LAN Unsloth instances (`GET /v1/models`), tagging source machine and `loaded` state.
- Implement researched HuggingFace prompt templates, schema guidance, and deterministic lyric/style normalizers for all Unsloth Studio music model families (`ACE-Music-V1-Flash`, `ACE-Step 1.5`, `MiniMax-Music3`, `YuE2-3B`, `HeartMuLa`, `Stable-Audio-3`, `MiDashengLM-Gen`, `ControlFoley`, plus generic fallback).
- Support generating songs from any combination of the three inputs (Lyrics, Style, General Song Input — including empty inputs and non-lyric/instrumental tracks), plus optional "Draft with LLM" preview before audio synthesis.
- Use the loaded LLM to name generated songs from input context (with deterministic filename slug sanitization and honest fallback if no LLM is loaded), write dated folders (`outputs/YYYY-MM-DD/YYYYMMDD-HHMMSS_<slug>/` with `<slug>.wav`, `metadata.json`, `song.txt`), and power in-browser audio playback (with HTTP Range seeking and queue controls) and sorting dropdown (`newest`, `oldest`, `title_asc`, `title_desc`, `duration_desc`, `duration_asc`, `model`).

### Non-goals

- Storing plaintext API keys on disk or returning raw secret values to browser JavaScript (explicitly prohibited by `pqc-secrets` and `ainish-security`).
- Exposing the local Blood DJ server on `0.0.0.0` (loopback-only `127.0.0.1` by default).
- Modifying remote Windows firewall or `sshd_config` settings (report actionable LAN guidance instead).

### Constraints and invariants

- Threat model: protect `pqc-secrets` keys, local filesystem, and browser DOM from leakage, path traversal, command injection, SSRF, and XSS.
- Validate secret variable names strictly (`^[A-Z0-9_]{1,128}$`), invoke `pqc-secrets` via `std.sys.Process` arg arrays (no shell), hold secrets in memory only.
- Validate Unsloth URLs (`http://`/`https://`, block cloud metadata endpoints) and enforce strict path containment under `outputs/`.
- Render all untrusted/LLM text with `textContent` and serve strict security headers (CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).
- Keep Blood source clean, modular, tested via `blood test`, verified via `blood check`, `blood lint`, `blood build`, `opsec-gate`, and `pqc-gate`.

### Proposed architecture

```text
Browser UI (HTML/CSS/JS served by Blood, textContent-only)
   │  GET/POST /api/{config,secrets/names,models,schemas,draft,generate,tracks,audio}
   ▼
Blood Native Server (127.0.0.1:8420, pkg/http + std.sys)
   ├─ config & discovery (settings.json [no secrets], ~/.ssh/config parser, local default)
   ├─ secrets (pqc-secrets CLI via std.sys.Process -> in-memory map, names-only list)
   ├─ model_schemas (HuggingFace templates + normalizers for 8 music families + fallback)
   ├─ unsloth_client (GET /v1/models, POST /v1/chat/completions, POST /v1/audio/run, GET clip)
   │     ├─ Local Unsloth (http://127.0.0.1:8888 + Local key var)
   │     └─ LAN Unsloth   (discovered LAN URL    + WINDOWS_UNSLOTH_API_KEY)
   └─ track_store (outputs/YYYY-MM-DD/YYYYMMDD-HHMMSS_<slug>/{<slug>.wav,metadata.json,song.txt})
```

### Interfaces and data

- Server CLI: `live_ai_dj` (reads optional `DJ_PORT`, `DJ_OUTPUT_DIR`, `DJ_CONFIG_DIR` env vars; defaults to `127.0.0.1:8420`, `./outputs`, `./.local-ai-gen-dj`).
- REST API:
  - `GET /` and `/assets/*` — DJ studio browser SPA (embedded/static).
  - `GET /api/health` — server health and version.
  - `GET /api/settings` & `POST /api/settings` — read/update non-secret settings (connection mode `lan|local|both`, local/LAN URLs, local/LAN `pqc-secrets` key variable names, per-role default target, default duration, discovered SSH LAN host candidates, secret availability booleans).
  - `GET /api/secrets/names` — sorted key names from `pqc-secrets list` (never values).
  - `GET /api/schemas` — researched HuggingFace prompt schemas & capabilities for all supported music models.
  - `GET /api/models` — queries Local and/or LAN Unsloth `GET /v1/models`, returns classified `music_models`, `llm_models`, and per-instance connection status/diagnostics.
  - `POST /api/draft` — runs the loaded LLM with the chosen music model's HuggingFace prompt schema to fill Style, Lyrics, and Title from any subset of the 3 inputs.
  - `POST /api/generate` — runs full pipeline (optional LLM expansion + LLM song naming + Unsloth `POST /v1/audio/run` + clip download + dated folder save) and returns created track metadata.
  - `GET /api/tracks` — lists dated output tracks with `sort` (`newest|oldest|title_asc|title_desc|duration_desc|duration_asc|model`), `q`, and `date` query params.
  - `GET /api/tracks/{date}/{folder}/audio` — serves WAV audio with `Accept-Ranges: bytes` and HTTP 206 partial content support.
  - `DELETE /api/tracks/{date}/{folder}` — deletes a contained track folder.

### Files and symbols

- `package.blood` & `package.lock` — Blood package manifest (`http`, `tls.awslc`/`crypto.awslc` or `tls.Disabled`, capabilities).
- `src/main.blood` — entrypoint wiring Blood host layers, HTTP server, and graceful shutdown.
- `src/config.blood` — settings structs, URL/secret-name validators, `~/.ssh/config` LAN host discovery, local Unsloth default.
- `src/secrets.blood` — `pqc-secrets` process integration (names listing, in-memory key lookup, zero disk/log leakage).
- `src/model_schemas.blood` — HuggingFace prompt templates, model classifier, normalizers, and Unsloth `MusicSpec` metadata.
- `src/unsloth.blood` — Local/LAN/Both Unsloth HTTP client (`/v1/models`, `/v1/chat/completions`, `/v1/audio/run`, clip download) and LLM drafting/naming orchestration.
- `src/tracks.blood` — dated output storage, slug sanitizer, path-containment validation, sorting, and WAV range streaming.
- `src/server.blood` — Blood `http.App` router, API handlers, security headers, static asset serving.
- `web/index.html`, `web/styles.css`, `web/app.js` — responsive dark studio Live AI DJ web UI.
- `src/*_tests.blood` — unit & loopback HTTP tests covering schemas, validators, SSH parser, track sorting/containment, and mocked Unsloth flows.
- `llms.txt` & `.gitignore` — updated DOX index and ignore rules for `outputs/`, `.local-ai-gen-dj/`, `.blood/`, build binaries.

### Alternatives considered

| Alternative | Why rejected |
|---|---|
| Python/FastAPI or Node backend | Operator explicitly requested building the application in Blood (`anomalyco/blood`). |
| Storing API keys in `settings.json` | Violates `pqc-secrets` zero-plaintext-on-disk contract. |
| Single Local-or-LAN toggle only | Operator explicitly requested viewing both connections in Settings and running both simultaneously so one machine can host the music model and the other the LLM. |

### Risks and mitigations

| Risk | Mitigation |
|---|---|
| Blood v0.0.29 pre-alpha API differences in `pkg/http` or `tls.awslc` | Inspect `blood map --sig` and `blood guide` directly before coding; test `blood check`/`blood test` incrementally after each module. |
| Windows Unsloth currently bound to `127.0.0.1:8888` on LAN host | Show clear per-instance diagnostics in UI explaining how to enable LAN access in Unsloth Studio Settings; test HTTP pipeline end-to-end with Blood `http.Client.Stub` and local loopback mock server. |
| Large WAV audio downloads timing out or hitting default response byte caps | Configure explicit generous client timeout and `max_response_bytes` for `/v1/audio/run` and clip download. |
| OpSec gate rejecting local paths or private IPs | Never hardcode personal paths or private IPs in tracked files; discover SSH LAN hosts dynamically at runtime; run `opsec-gate` and `pqc-gate` before completion. |

## 4. Clarifications

### 4.1 Connection discovery & split-host mode

- **Question:** How should LAN and Local Unsloth defaults be discovered and toggled?
- **Options:** 1. Hardcoded placeholder; 2. Discover LAN host from SSH config, local default from local Unsloth CLI, show both in Settings, and support Local / LAN / Both simultaneous mode.
- **Selected:** Use SSH connections to discover LAN host, find local machine's Unsloth defaults, show both in Settings, select which connection to use, and allow running both simultaneously (e.g. music model on one machine, LLM on the other).
- **Trade-off accepted:** Requires per-role target routing and merging model catalogs across two instances in `Both` mode.
- **asked:** operator

### 4.2 Unsloth Studio audio/music API contract

- **Question:** Which endpoints and payloads does Unsloth Studio use for music models and loaded model discovery?
- **Options:** 1. `/v1/audio/speech`; 2. `/v1/models` + `/v1/chat/completions` + `/v1/audio/run`.
- **Selected:** `GET /v1/models`, `POST /v1/chat/completions`, and `POST /v1/audio/run` (`workflow: "music"`).
- **Trade-off accepted:** Handles both `clips[].url` download and inline `audio.data` base64 fallback.
- **asked:** resolved from code
- **resolved by:** `unslothai/unsloth` `studio/backend/models/inference.py`, `studio/backend/core/inference/audio_cpp_models.py`, and live Windows `/v1/models` response.

## 5. Todos

- [x] **T1** Bootstrap local main scaffold, cut worktree `feat/blood-live-ai-dj`, and log COMMS/task record.
  - from: §3 | done when: worktree active on `feat/blood-live-ai-dj` with plan & task files committed | verify: `git worktree list && git status -sb`
- [x] **T2** Initialize Blood package (`package.blood`, `package.lock`) with `http` and TLS deps, and verify `blood check` + `blood test`.
  - from: §3 | done when: skeleton Blood project compiles and passes smoke test | verify: `blood check && blood test`
- [x] **T3** Implement `src/config.blood` (settings persistence, URL/var-name validation, `~/.ssh/config` LAN discovery, local default) and `src/secrets.blood` (`pqc-secrets` runtime lookup & key names).
  - from: §3 | done when: unit tests verify SSH discovery, URL SSRF guards, secret-name validation, and `pqc-secrets` parsing | verify: `blood test`
- [x] **T4** Implement `src/model_schemas.blood` with HuggingFace prompt templates, model classification, and lyric/style normalizers for all 8 music model families + fallback.
  - from: §3 | done when: unit tests verify classification of real Unsloth `/v1/models` shapes and schema normalization for vocal & instrumental inputs | verify: `blood test`
- [x] **T5** Implement `src/unsloth.blood` (dual Local/LAN/Both client, 3-input generation matrix, LLM drafting & song naming, `/v1/audio/run` + clip download) and `src/tracks.blood` (dated folders, slug sanitizer, path containment, sorting, Range streaming).
  - from: §3 | done when: loopback & unit tests pass for Local, LAN, and Both split-host flows, all 3-input combinations, and dated track sorting/streaming | verify: `blood test`
- [x] **T6** Implement `src/server.blood`, `src/main.blood`, and browser UI (`web/index.html`, `web/styles.css`, `web/app.js`) with connection bar, Settings modal (Local + LAN + Both + editable `pqc-secrets` key names), 3-input studio, schema inspector, live DJ player, and sortable dated library.
  - from: §3 | done when: `blood build`, `blood check`, `blood lint`, and live browser/API smoke checks succeed | verify: `blood check && blood lint && blood test && blood build`
- [x] **T7** Update `llms.txt` DOX index, `.gitignore`, task/COMMS/memory records, and run `opsec-gate` and `pqc-gate`.
  - from: §3 | done when: all security/lint/test gates pass with zero new findings | verify: `node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py`

## 6. Verification

- `blood test` — all Blood unit & HTTP loopback tests pass.
- `blood check && blood lint` — zero compiler or lint errors.
- `blood build` — native binary compiles cleanly.
- Live local server smoke test against running Blood binary (settings, secret names, schemas, tracks, mocked Unsloth generation & Range WAV playback, plus UI inspection).
- `node .github/scripts/opsec/opsec-gate.mjs` and `python3 .github/scripts/opsec/pqc-gate.py` — PASS with zero findings on branch changes.

## 7. Open Decisions

- None.
