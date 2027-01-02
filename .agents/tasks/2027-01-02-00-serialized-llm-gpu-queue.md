# Task: Serialized Per-Instance LLM & GPU Queue, Raised LLM Timeouts, and Crash-Safe Queue Recovery

- **Status:** verifying
- **Branch:** `fix/serialized-llm-gpu-queue`
- **Plan:** `.agents/plans/2027-01-02-00-serialized-llm-gpu-queue.md`

## Checklist
- [x] Raise `call_chat_completion` timeouts (6m headers / 7m total), add bounded transient timeout/503 retry, and add `/api/inference/active-generations` busy probe (`src/unsloth.blood`, `src/server.blood`)
- [x] Implement per-instance FIFO LLM + Audio serialization (`find_blocking_llm_job`, `waiting_for_llm`, external busy wait), `MAX_ACTIVE_JOBS = 8`, `WorkerChild` crash reaping, and startup orphan recovery (`src/jobs.blood`, `src/main.blood`)
- [x] Update `web/app.js` and `web/index.html` for `waiting_for_llm` badge and 8-slot serialized queue cap
- [x] Add regression tests, update `.agents/`, run all Blood + OpSec/PQC/SIM/CI gates, and open PR
