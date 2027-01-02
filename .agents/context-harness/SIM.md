# Self-Improvement Memory

- format: `ainish-rag/sim/v1`
- next_id: 5
- problems: 4

This file is generated from `sim.json`. Do not edit it by hand.
Memory belongs to the harness optimizer, not the task-solving policy.

## P1: DOX llms.txt index update for generation ratings and feedback module

- opened_round: 1
- attempts: 1

### Attempt 1 (round 1)

- accepted: true
- what: Documented persistent thumbs-up/down rating contract and added src/feedback.blood to llms.txt Child DOX Index
- rationale: Keep root llms.txt synchronized with new src/feedback.blood module and rating/taste-feedback API contracts
- files: llms.txt
- predicted: blood-tests-and-dox-accuracy
- fixed: blood-tests-and-dox-accuracy
- missed: (none)
- passed/total: 30/30
- provenance: domain=dox-docs; benchmark=blood-test; policy=manual-dox-sync; harness_generation=0; recorded_at=2027-01-01T06:42:03Z

## P2: DOX llms.txt update for music model nomenclature, quant, and size parsing

- opened_round: 1
- attempts: 1

### Attempt 1 (round 1)

- accepted: true
- what: Documented model nomenclature/quant/size parsers and Unsloth model-options/gguf-variants/cached-gguf endpoints in llms.txt
- rationale: Keep root llms.txt aligned with updated src/model_schemas.blood and src/unsloth.blood discovery contracts
- files: llms.txt
- predicted: blood-tests-and-dox-accuracy
- fixed: blood-tests-and-dox-accuracy
- missed: (none)
- passed/total: 32/32
- provenance: domain=dox-docs; benchmark=blood-test; policy=manual-dox-sync; harness_generation=0; recorded_at=2027-01-01T08:30:36Z

## P3: DOX llms.txt update for authoritative /v1/status live quantization endpoint

- opened_round: 1
- attempts: 1

### Attempt 1 (round 1)

- accepted: true
- what: Updated src/unsloth.blood description in llms.txt from /api/inference/audio/model-options to authoritative /v1/status
- rationale: Prevent catalog-default Q8_0 misreporting when F16 is actually loaded on Unsloth Studio
- files: llms.txt
- predicted: accurate-live-v1-status-quant-and-dox
- fixed: accurate-live-v1-status-quant-and-dox
- missed: (none)
- passed/total: 32/32
- provenance: domain=dox-docs; benchmark=blood-test; policy=manual-dox-sync; harness_generation=0; recorded_at=2027-01-01T23:52:13Z

## P4: DOX llms.txt update for src/jobs.blood serialized LLM/GPU queue and active-generations probe

- opened_round: 1
- attempts: 1

### Attempt 1 (round 1)

- accepted: true
- what: Added src/jobs.blood and /api/inference/active-generations to llms.txt Child DOX Index
- rationale: Document per-instance FIFO LLM and GPU serialization contract in root llms.txt
- files: llms.txt
- predicted: blood-tests-and-dox-accuracy
- fixed: blood-tests-and-dox-accuracy
- missed: (none)
- passed/total: 33/33
- provenance: domain=dox-docs; benchmark=blood-test; policy=manual-dox-sync; harness_generation=0; recorded_at=2027-01-02T00:16:52Z
