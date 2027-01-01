---
task_format: ainish/task/v1
slug: blood-live-ai-dj
date: 2026-12-31
status: done
branch: feat/blood-live-ai-dj
plan: .agents/plans/2026-12-31-23-blood-live-ai-dj.md
---

# Task: Live Local AI Gen DJ in Blood

- **Scope:** `package.blood`, `package.lock`, `README.md`, `src/`, `web/`, `llms.txt`, `.gitignore`, `.agents/`
- **Objective:** Build the local browser-based Live Local AI Gen DJ web server and UI in Blood `v0.0.29`, integrating Local/LAN/Both Unsloth Studio instances, `pqc-secrets` runtime API key resolution (`WINDOWS_UNSLOTH_API_KEY` + editable var names), SSH/local endpoint discovery, HuggingFace music model prompt schemas, 3-input song generation, LLM naming, dated file outputs, playback, and sorting.
- **Verification Results:**
  - `blood check`: PASS (`ok: check`)
  - `blood lint`: PASS (`ok: 0 lint findings`)
  - `blood test`: PASS (15/15 passed, 0 failed, 0 skipped, 0 refused)
  - `blood build -o ./live_ai_dj`: PASS (native macOS arm64 binary with AWS-LC TLS)
  - `node --check web/app.js`: PASS
  - Live binary E2E smoke test: PASS (10/10 checks — real `pqc-secrets` `WINDOWS_UNSLOTH_API_KEY` Bearer auth, real SSH config LAN discovery, Both/Split-host routing, vocal + style-only instrumental generation, dated files, sorting, HTTP 206 Range WAV playback)
  - `opsec-gate`: PASS (0 active findings across 29 rules)
  - `pqc-gate.py`: PASS
- **Unverified / Host Notes:** Live generation directly against the remote Windows host over LAN timed out because Windows Unsloth Studio Desktop is currently bound to `127.0.0.1:8888` (and Windows `sshd_config` disables TCP forwarding); enabling Local Network access in Windows Unsloth Studio Settings exposes it on port `8888` for direct LAN calls.
