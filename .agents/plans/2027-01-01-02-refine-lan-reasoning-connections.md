---
plan_format: ainish/plan/v1
slug: refine-lan-reasoning-connections
date: 2027-01-01
status: done
branch: fix/lan-connection-and-reasoning
worktree: ../local-ai-gen-dj-wt-lan-refine
task_record: .agents/tasks/2027-01-01-02-refine-lan-reasoning-connections.md
operator: user
---

# Plan: Refine LAN Unsloth Connection Handling & Reasoning-Model Compatibility

## 1. Problem

Live inspection of the open browser tab via `CuaDriver` MCP and live diagnostics on the LAN Windows Unsloth Studio host revealed three concrete gaps before live generations run smoothly:
1. Reasoning LLMs loaded in Unsloth Studio (such as `unsloth/Muse-Glimmer-1.5-30B-GGUF` with default `reasoning_effort: "high"`) can exhaust small `max_tokens` budgets (`120` for title naming, `1200` for drafting) inside thinking tokens before emitting JSON.
2. Long music renders (3+ minutes on Vulkan/Metal GPUs) exceed the local Blood server's 2-minute `idle_ms`/`write_ms`, and probing `/v1/models` while a track is actively rendering can take >5 seconds.
3. The LAN unreachable diagnostic banner should point directly to Unsloth Studio Desktop's exact setting (`Settings → Remote & LAN → LAN access`) and surface port/key diagnostics cleanly.

## 2. Anchor Facts

- Windows Unsloth Studio Desktop currently has `audio-cpp/ACE-Music-V1-Flash-GGUF` and `unsloth/Muse-Glimmer-1.5-30B-GGUF` loaded, launched with `--api-only -H 127.0.0.1 -p 8888` and `--chat-template-kwargs {"reasoning_effort": "high"}` — established from live Windows process/log inspection.
- Unsloth Studio's `ChatCompletionRequest` supports `reasoning_effort: "low"` and exposes LAN access via `Settings → Remote & LAN → LAN access` (ports `8888..8908`) — established from `unslothai/unsloth` `studio/backend/models/inference.py` and `studio/backend/utils/lan_access_settings.py`.
- Open Brave tab `Live Local AI Gen DJ` verified via `CuaDriver` MCP (`get_window_state`, background delivery) showing `pqc ok: WINDOWS_UNSLOTH_API_KEY` and `LAN: unreachable` (`TimeoutPhase.Connect`).

## 3. Plan

### Goals

- Pass `reasoning_effort: "low"` with generous `max_tokens` (`4096` for draft, `1024` for song naming) in `POST /v1/chat/completions` and recover structured JSON safely if a reasoning model leaves `content` sparse.
- Increase Blood HTTP server `idle_ms` (`900_000`) and `write_ms` (`300_000`) and `/v1/models` probe header/total timeouts (`15_000`/`20_000`) so active renders don't time out probes or browser responses.
- Update the LAN diagnostic hint in `src/unsloth.blood` to the exact Unsloth Studio menu path (`Settings → Remote & LAN → LAN access`) and add tests for reasoning-model completion handling.

### Non-goals

- Modifying remote Windows desktop UI settings or firewall rules unattended.

### Constraints and invariants

- Maintain 0 `blood lint` findings, 0 `opsec-gate` findings, `pqc-gate` PASS, and zero hardcoded private IPs or local paths.

### Files and symbols

- `src/unsloth.blood` — `ChatCompletionBody`, `call_chat_completion`, `probe_single_instance`, `draft_song_with_llm`, `generate_song`.
- `src/main.blood` — `ServeOptions.config` timeouts.
- `src/pipeline_tests.blood` — reasoning-model JSON + timeout/payload assertions.

## 4. Clarifications

### 4.1 Direct merge permission

- **Question:** Proceed to land refinements on `main` and restart the running server?
- **Selected:** Operator granted explicit permission to merge onto `main` and immediately restart the server so updates are visible in the browser ASAP.
- **asked:** operator

## 5. Todos

- [x] **T1** Cut worktree `fix/lan-connection-and-reasoning` off `origin/main` and update `src/unsloth.blood`, `src/main.blood`, and `src/pipeline_tests.blood`.
  - from: §3 | done when: Blood check, lint, tests, and build pass | verify: `blood check && blood lint && blood test && blood build -o ./live_ai_dj`
- [x] **T2** Push PR #2, verify all GitHub Actions CI checks pass, merge to `main`, remove worktree, rebuild and restart `./live_ai_dj` on `main`, and verify refreshed UI in Brave via `CuaDriver` MCP.
  - from: §3 | done when: PR #2 merged, `main` fast-forwarded, live server restarted, Brave tab refreshed | verify: `gh pr checks --watch && git status -sb`

## 6. Verification

- `blood check && blood lint && blood test && blood build -o ./live_ai_dj`
- `node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py`
- GitHub Actions CI green on PR #2, then refreshed Brave screenshot via `CuaDriver` MCP.

## 7. Open Decisions

- None.
