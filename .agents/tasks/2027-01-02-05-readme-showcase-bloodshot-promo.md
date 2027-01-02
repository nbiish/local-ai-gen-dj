# Task — README showcase, screenshots, bloodshot promo, social plan

- **Plan:** [`2027-01-02-05-readme-showcase-bloodshot-promo.md`](../plans/2027-01-02-05-readme-showcase-bloodshot-promo.md)
- **Branch:** `docs/readme-showcase-bloodshot-promo` (worktree `../local-ai-gen-dj-wt-showcase`, off `origin/main` `bf3e28d`)
- **Status:** done — PR #17 open to `main`, **all CI checks green** (`ae43152`): OpSec & PR Security Gate, ainish-opsec-gate, Workflow hardening (actionlint + zizmor), CodeQL ×2, Dependency Review, SCA & IaC, gitleaks, license-sync guard. `sync` skipped by design (runs on push to main / weekly).
- **Post-merge correction (PR #18):** the deliverable read-back caught `docs/media/local-ai-gen-dj-promo.mp4` missing from the merged tree — the global `**/*.mp4` ignore (Omni Extractor safety) had silently excluded it. Fixed with a path-scoped `.gitignore` negation, a force-add of the 6.3 MB render, and a `docs/llms.txt` contract line; CI green; merged as PR #18.

## What was delivered

| # | Item | Evidence |
|---|---|---|
| T1 | 6 real app screenshots, 2× DPR, vision-verified | `assets/screenshots/*.png` (3200×2000, 2880×1800, 1600×1000) |
| T2 | 30 s promo film written in bloodshot, verifier CLEAN | `docs/film/gen_dj_promo/gen_dj_promo.blood.txt`; `verify` → 1800 frames / 0 findings |
| T3 | Rendered promo + contact sheet | `docs/media/local-ai-gen-dj-promo.mp4` (1080p30, 6.5 MB); `qa` → `passed: true` |
| T4 | SEO README rewrite, Blood-first | `README.md`; all links/anchors resolve; §2 citation + §3 support block |
| T5 | Canonical legal files + FUNDING + license-sync | 7 files `cmp`-identical to canonical |
| T6 | Social launch plan | `docs/social-launch-plan.md`; X 269/280, Bluesky 298/300, Telegram 280/280 |
| T7 | DOX pass | root `llms.txt` + new `docs/llms.txt` |

## Gates

- `blood check` ok · `blood lint` 0 findings · `blood test` 33/33 · `blood build` ok
- `opsec-gate --staged` over the full change set: **PASS (0 active findings across 29 rules)**
- `pqc-gate.py` PASS · `opsec-ci.test.mjs` 6/6

## Operator decisions and how they were applied

- Operator (2027-01-02): the canonical legal files are intended to carry their content, including the California AG CCPA complaint address; do not edit them.
- Applied as: (1) `opsec-rules.json` → `opsec-personal-email.allowPatterns` gained one exact entry, `^privacy@doj\.ca\.gov$`. Verified surgical with a staged negative probe: two different fabricated `.gov` addresses on the same line as the allowlisted one both still fire (rule PASS→FAIL on the probe, FAIL→PASS when removed). (2) `license-sync.yml`: `actions/checkout@v4` → pinned to the `v4` tag's commit SHA (`11d5960a…`) at lines 26 and 84. This is a strengthening deviation from canonical bytes; license-sync's own byte-check covers `LICENSE critical.md LICENSE-OPEN-FAIR-SHARE.md CONTRIBUTING-OPEN.md`, not the workflow, so it does not trip §7 CI. The guard job's checkout also sets `persist-credentials: false` (zizmor `artipacked`; it only fetches and compares); the sync job keeps persisted credentials under the repo's `# zizmor: ignore[artipacked]` annotation because it must `git push` the integration branch. Upstreaming the pin to `license-for-all-works` is recommended so canonical and this copy re-converge.

## Deliberately not done

- No edits to any canonical legal text (`LICENSE`, `CONTRIBUTING*`, `Terms-of-Service.md`, `Privacy-Policy.md`, `LICENSE-OPEN-FAIR-SHARE.md`) — still `cmp`-identical to canonical.
- No `gh repo edit` (description/topics) — remote write left to the operator.
- No social posts published.
