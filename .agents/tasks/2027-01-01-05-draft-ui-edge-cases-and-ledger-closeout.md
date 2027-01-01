# Task: Draft UI Edge-Case Polish & Agent Ledger Closeout (PRs #8–#10)

- **Status:** verifying
- **Branch:** `fix/draft-ui-edge-cases-and-ledger-closeout`
- **Plan:** `.agents/plans/2027-01-01-05-draft-ui-edge-cases-and-ledger-closeout.md`

## Checklist
- [x] Complete PR #10 live rollout (`live_ai_dj.new` -> `live_ai_dj`, singular server on `127.0.0.1:8420`) and live 10s Draft -> Edit -> Generate verification (0 LLM re-draft calls, `title_source: "draft"`, synthetic track cleaned up)
- [x] Fix `loadSchemaExampleBtn` stale draft reset, `insertLyricSectionTag` button sync, and active-render drafting status overlay in `web/app.js`
- [x] Close out `.agents/tasks/` and `.agents/comms/2027-01-01-team.md` for merged PRs #8, #9, and #10 and run DOX pass on `llms.txt`
- [x] Pass `blood check`, `blood lint`, `blood test`, `node --check web/app.js`, `opsec-gate`, and `pqc-gate`
- [ ] Push branch, open PR to `main`, verify green CI, and prompt operator for merge approval
