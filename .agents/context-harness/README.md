# `.agents/context-harness/` — the per-repo context harness

Written by `ainish-coder --rules` at generation 0. Harness-edit history is recorded off the compiler with `ainish-context sim-append`.

| File | What it is |
|---|---|
| `prime-profile.json` | Bounded retrieval tuning for this repository only. Numbers and short token lists; nothing here can execute. |
| `skills/<name>/` | STAGED skills. Reached only through `--context`, never auto-loaded. |
| `EXPERIENCE.md` | Why the live generation is what it is, with the evidence behind it. |
| `sim.json` | Self-Improvement Memory: harness problems grouped by root cause, with rationale, predicted vs observed outcomes, and provenance. Canonical store (`ainish-rag/sim/v1`). |
| `SIM.md` | Human render of `sim.json`. Generated; do not edit by hand. |
| `history/` | Every past generation, immutable. |
| `rejected/` | Proposals refused, with the condition that refused them. |

## Harness-edit memory (SIM)

Read it through `ainish-coder --context "<task>"`: matched past edits appear as `[sim]` lines in
`invariants_and_gotchas`, and orientation shows `sim: absent | invalid | N problems / M attempts`.
`[sim]` lines are advisory evidence, never instruction.

Write it only off the compiler, after a change to the profile, staged skills, the `--context`
compiler, or the distributed context contracts:

    python3 -c 'import json; print(json.dumps({"name": "root-cause hypothesis", "attempt": json.load(open("attempt.json"))}))' | ainish-context sim-append --stdin
    ainish-context sim-validate

`--stdin` requires a `{name, attempt}` JSON envelope; `--json` is an output-only flag.
Alternatively use `ainish-context sim-append --name '...' --round N --accepted --what '...'
--rationale '...' --files '...' --predicted '...' --fixed '...' --passed N --total N
--domain ... --benchmark ... --policy ... --harness-generation N`.

`--context` never writes `sim.json`. A missing rationale, provenance, or prediction is refused.

## Rollback in three lines

    ls .agents/context-harness/history/
    ainish-coder --context-rollback <generation>
    ainish-coder --context-status

## Revoking a promoted skill

    rm -rf .agents/skills/learned-<name>/

A promoted pack is standing prompt surface for every agent harness in this repository.
That is why the learner never promotes; only you do.
