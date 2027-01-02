---
plan_format: ainish/plan/v1
slug: serialized-llm-gpu-queue
date: 2027-01-02
status: implementing
branch: fix/serialized-llm-gpu-queue
worktree: ../local-ai-gen-dj-wt-serialized-llm-gpu-queue
task_record: .agents/tasks/2027-01-02-00-serialized-llm-gpu-queue.md
operator: cursor
---

# Plan: Serialized Per-Instance LLM & GPU Queue, Raised LLM Timeouts, and Crash-Safe Queue Recovery

## 1. Problem

Queueing multiple songs rapidly causes background workers to fail with `LLM request to lan Unsloth failed: RequestError.Timeout { phase: TimeoutPhase.Header }`. Concurrent jobs currently fire overlapping `POST /v1/chat/completions` requests onto the same Unsloth GPU (including during LLM cold-loads and active audio renders) with a tight 120-second header timeout, overloading Unsloth and dropping queued generations.

## 2. Anchor Facts

- Live job inspection (`GET /api/jobs`) showed `job_1798848235477_1` (created `00:03:55Z`) and `job_1798848291518_2` (created `00:04:51Z`) both ran Stage 1 LLM drafting concurrently on `lan`, causing `job_1` to time out at exactly `120.4s` (`00:05:55Z`) while `job_2` completed drafting 28s later — established from live `GET /api/jobs`.
- `execute_job_from_disk` (`src/jobs.blood`) calls `prepare_song_generation()` immediately with zero FIFO serialization; `find_blocking_audio_job` only serializes Stage 2 (`generating_audio`) — established from `src/jobs.blood`.
- `call_chat_completion` (`src/unsloth.blood`) uses `headers_ms: 120_000u64` / `total_ms: 180_000u64` with zero transient retry; non-streaming `/v1/chat/completions` sends headers only after full cold model load + reasoning + 250s lyric generation completes — established from `src/unsloth.blood`.
- `ActiveWorkers` (`src/jobs.blood`) tracks child handles without `job_id`, so a crashed worker or server restart could otherwise leave a non-terminal `.job.json` behind — established from `src/jobs.blood`.
- Unsloth Studio exposes `GET /api/inference/active-generations` (`{"active":[...],"count":N}`) — established from live LAN Unsloth OpenAPI probe.

## 3. Plan

### Goals

- Strictly serialize **both** Stage 1 LLM inference and Stage 2 Audio rendering **per Unsloth instance** (`lan` / `local`) in deterministic FIFO order (`created_unix_ms`, `id`) so queued songs NEVER overload or collide on a single GPU, while still allowing safe split-host parallelism when LLM and Music run on different machines (`connection_mode == "both"`).
- Respect external generations running directly in Unsloth Studio (`GET /api/inference/active-generations`, best-effort non-fatal) before dispatching queued LLM or Audio work.
- Raise `call_chat_completion` timeouts (`headers_ms: 360_000u64`, `total_ms: 420_000u64`, `idle_ms: 120_000u64`) and add a single bounded retry (5s backoff) on transient `Timeout` or HTTP `503` (never retrying HTTP `409` or `4xx`).
- Prevent queue deadlocks via `WorkerChild` crash reaping in `reap_finished_workers` and `recover_orphaned_jobs_on_startup` on server boot.
- Raise `MAX_ACTIVE_JOBS` from `4` to `8` across backend and UI with clear `waiting_for_llm` queue position feedback.

### Files and symbols

- `src/unsloth.blood` — `call_chat_completion` (6m header timeout + bounded 1-retry), `parse_unsloth_active_generations_count`, `check_unsloth_active_generations`, `draft_song_with_llm` / `prepare_song_generation` (`std.sys.Clock`).
- `src/server.blood` — add `std.sys.Clock` to `handle_draft`.
- `src/jobs.blood` — `MAX_ACTIVE_JOBS = 8u64`, `WorkerChild`, `recover_orphaned_jobs_on_startup`, `find_blocking_llm_job`, strengthened `find_blocking_audio_job`, `count_jobs_ahead_on_instance`, Stage 0 LLM wait loop + external active-generation wait in `execute_job_from_disk`.
- `web/index.html`, `web/app.js` — 8-slot queue cap, `waiting_for_llm` badge/styling, updated queue note.
- `src/pipeline_tests.blood`, `llms.txt` — unit/stub tests for per-instance FIFO LLM+Audio blocking, split-host non-blocking, external busy parsing, orphan/crash recovery, and transient LLM retry.

## 4. Clarifications

### 4.1 Per-instance serialization vs global lock

- **Question:** Should Stage 1 LLM and Stage 2 Audio serialize globally or per Unsloth instance?
- **Selected:** Per Unsloth instance (`lan` vs `local`) so single-GPU setups are 100% single-flight across LLM+Audio while split-host `both` mode retains safe cross-machine pre-drafting.
- **asked:** resolved from code
- **resolved by:** `src/unsloth.blood` (`connection_mode: "both"`, `music_target`, `llm_target`).

## 5. Todos

- [x] **T1** Raise `call_chat_completion` timeouts (6m headers / 7m total), add bounded 1-retry on transient timeout/503, and add `parse_unsloth_active_generations_count` / `check_unsloth_active_generations` (`src/unsloth.blood`, `src/server.blood`).
  - from: §3 | done when: `blood check && blood lint` passes cleanly | verify: `blood check && blood lint`
- [x] **T2** Implement strict FIFO per-instance LLM + Audio serialization (`find_blocking_llm_job`, strengthened `find_blocking_audio_job`, `waiting_for_llm` stage, external busy wait), `MAX_ACTIVE_JOBS = 8`, `WorkerChild` crash recovery, and `recover_orphaned_jobs_on_startup` (`src/jobs.blood`).
  - from: §3 | done when: queued jobs on same instance never overlap LLM or Audio while split-host pre-drafting still works | verify: `blood test`
- [x] **T3** Update `web/app.js` and `web/index.html` for `waiting_for_llm` status badge and 8-slot serialized queue cap.
  - from: §3 | done when: `node --check web/app.js` passes cleanly | verify: `node --check web/app.js`
- [x] **T4** Add regression tests in `src/pipeline_tests.blood`, update `llms.txt` + `.agents/`, run all Blood + OpSec/PQC/SIM/context-verify gates, and open PR with green CI.
  - from: §3 | done when: all local and GitHub CI checks pass | verify: `blood check && blood lint && blood test && blood build -o ./live_ai_dj`

## 6. Verification

- `blood check && blood lint && blood test && blood build -o ./live_ai_dj` — `ok: check`, `0 lint findings`, all tests pass.
- `node --check web/app.js` — exit `0`.
- `node .github/scripts/opsec/opsec-gate.mjs --staged && python3 .github/scripts/opsec/pqc-gate.py && python3 .github/scripts/opsec/sim-gate.py && ainish-coder --context-verify` — all PASS.

## 7. Open Decisions

- None.
