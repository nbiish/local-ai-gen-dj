---
plan_format: ainish/plan/v1
slug: readme-showcase-bloodshot-promo
date: 2027-01-02
status: done
branch: docs/readme-showcase-bloodshot-promo
worktree: ../local-ai-gen-dj-wt-showcase (sibling of the main checkout)
task_record: .agents/tasks/2027-01-02-05-readme-showcase-bloodshot-promo.md
operator: question-me
---

# Plan: SEO README showcase + Bloodshot promo film + social plan

<!-- Status note: implementing directly. Two operator decisions arrived mid-recon and are logged
in §4 (the film, and the screenshot route). -->

## 1. Problem

The operator wants an SEO-optimized product showcase for the repository README and a plan for
social posts advertising the project. The strongest hook is that this app is written in Blood,
the newly released language from Anomaly that is currently trending, and the README buries that:
it opens on a feature list and never says why Blood matters or that the app was built in the
newest release. Mid-task the operator added a second deliverable: open the application, take
screenshots, and make a fun marketing video with Anomaly's `bloodshot` film studio.

## 2. Anchor Facts

- The app is genuinely written in Blood v0.0.29 (`package.blood`, 12 `src/*.blood` modules, builds
  with `blood build`) — `README.md`, `llms.txt`, `src/`.
- Blood is real and trending: MIT, Anomaly (OpenCode team), public release 2026-12-22, 20k+ GitHub
  stars in its first week, compiles to native + WASM, no GC, typed effects — web search
  (dev.to, bitdoze, Vercel, App Developer Magazine, 2026-12-24..30).
- `bloodshot` 0.1.2 is Anomaly's code-first film studio, also written in Blood — installed via
  `brew install anomalyco/tap/bloodshot`, verified `bloodshot --version`.
- The repo is public (`nbiish/local-ai-gen-dj`) with an empty description, no topics, and
  0 stars — `gh repo view`.
- The live server answers on `127.0.0.1:8420` (PID 82740) — `curl`, `lsof`.
- LAN Unsloth (`192.168.1.248:8888`) is unreachable right now — `curl` returned 000.
- `critical.md` is byte-identical to canonical — `diff` against the raw `license-for-all-works` copy.
- The README has no §2 BibTeX citation and no §3 support block — `README.md`.
- `LICENSE`, `CONTRIBUTING.md`, `Terms-of-Service.md`, `Privacy-Policy.md`, and
  `.github/workflows/license-sync.yml` are all absent — `git ls-files`, `ls`.
- 24 generated tracks exist under `outputs/2027-01-01` and `outputs/2027-01-02`
  (gitignored) — `ls outputs/`.
- CI on a PR runs opsec-gate (staged diff scan), pqc-gate, gitleaks, actionlint, and zizmor —
  `.github/workflows/opsec-pr-gate.yml`.
- No `computer_use` tool exists in this session; `orca computer` exists but has no screenshot verb;
  `bsk screenshot` does — tool_search, `orca computer --help`, `bsk screenshot --help`.

## 3. Plan

### Goals

- A README that leads with the Blood angle, reads as a product showcase, and carries real
  screenshots of the running app.
- A short marketing film rendered with bloodshot from the real screenshots and a real
  AI-generated track, embedded in the README.
- A social media plan (platform-by-platform copy) for announcing the project.
- GitHub repo metadata (description, topics) filled in for search discoverability.

### Non-goals

- Changing application code or behaviour — this is docs and marketing only.
- Publishing any social post — the plan is the deliverable; the operator posts.
- Enabling GitHub Pages — the README is the showcase; a landing page is a follow-up.

### Constraints and invariants

- Work happens on a branch off `origin/main` in a worktree; never on `main`.
- Legal text is canonical: `LICENSE` etc. are fetched from `license-for-all-works` main, never
  hand-edited (AGENTS.md #14, critical.md §1.3, §7).
- No secrets in files, screenshots, or the film. Settings URLs are non-secret but the film and
  screenshots must not show key names beyond what the UI already renders publicly.
- The operator is the only commit author; no co-author trailers.
- OpSec gates must pass before the PR is opened.

### Proposed architecture

```
running app (8420) --bsk screenshot--> assets/screenshots/*.png
real 30s track (outputs/2027-01-02) ----copy---> film/assets/score.wav
                                                |
                       bloodshot film (.blood, 2D motion, 1080p60)
                                                |
                                   docs/media/local-ai-gen-dj-promo.mp4
                                                |
                               README.md (hero, screenshots, film, features,
                                 Blood section, quickstart, citation, support)
```

### Interfaces and data

- `README.md` — rewritten. Relative image paths to `assets/screenshots/` and `docs/media/`.
- `assets/screenshots/` — new PNGs, 1440x900-ish viewport, app at `127.0.0.1:8420`.
- `docs/media/local-ai-gen-dj-promo.mp4` — H.264 1920x1080 60fps, about 30s, with audio.
- `docs/social-launch-plan.md` — post copy per platform with a posting calendar.
- `.agents/tasks/2027-01-02-05-readme-showcase-bloodshot-promo.md` — task record.

### Files and symbols

- `README.md` — full rewrite into showcase structure.
- `assets/screenshots/*.png` — new.
- `docs/media/local-ai-gen-dj-promo.mp4` — new.
- `docs/social-launch-plan.md` — new.
- `.agents/tasks/2027-01-02-05-readme-showcase-bloodshot-promo.md` — new task record.

### Alternatives considered

| Alternative | Why rejected |
|---|---|
| Keep the README as-is and only add a Blood paragraph | Operator asked for a showcase; the feature-list opener is the problem. |
| Render the film with HyperFrames/Remotion instead of bloodshot | Operator named bloodshot specifically, and it keeps the whole stack Blood-native. |
| Wait for LAN Unsloth to come back before screenshots | Local server renders the full UI without the LAN; the connection state is honest either way. |
| Enable GitHub Pages as a landing page | Out of scope for this pass; noted as a follow-up. |

### Risks and mitigations

| Risk | Mitigation |
|---|---|
| bloodshot's pinned toolchain conflicts with the user's Blood 0.0.29 | Setup installs into the clone's `.toolchain/`, not `~/.local/blood`. Verified in `install-toolchain.sh`. |
| Film render is slow or fails on a brand-new toolchain | Render stills first (`--stills`), approve, then render the full film; fall back to ffmpeg+slides only if bloodshot cannot produce a file. |
| OpSec gate flags screenshot/media binary blobs | Only PNG/MP4/WAV are added; no text secrets; run the gate locally before pushing. |
| Screenshots show a disconnected LAN banner | It is the real state; the README copy describes split-host mode without claiming a live LAN session. |
| README overclaims (e.g. "first app written in Blood") | Unverifiable; copy says "built in Blood" and "one of the first" only where sourced. |

## 4. Clarifications

### 4.1 Marketing video tool

- **Question:** The operator steered mid-task: use computer-use to open the app, screenshot it, and
  make a fun marketing video with `anomalyco/bloodshot`.
- **Options:** 1. (Recommended) bloodshot film from real screenshots + a real generated track;
  2. HyperFrames composition; 3. ffmpeg slideshow.
- **Selected:** Option 1, per operator steering.
- **Trade-off accepted:** bleeding-edge toolchain (bloodshot 0.1.2, pinned Blood) may need
  debugging time; fallback is ffmpeg.
- **asked:** operator | resolved from code
- **resolved by:** operator message.

### 4.2 Screenshot route

- **Question:** No `computer_use` tool exists in this session. `orca computer` cannot take
  screenshots; `bsk screenshot` can.
- **Options:** 1. (Recommended) `bsk screenshot` against the live server; 2. `screencapture` of
  the Orca app window; 3. Skip screenshots.
- **Selected:** Option 1.
- **Trade-off accepted:** bsk drives a headless Brave profile, not the operator's real window.
- **asked:** resolved from code
- **resolved by:** tool_search, `orca computer --help`, `bsk screenshot --help`.

## 5. Todos

- [x] **T1** Capture app screenshots via `bsk screenshot` into `assets/screenshots/`.
  - from: §3 | done when: PNGs exist at the target viewport and each was visually verified | verify: `ls assets/screenshots` + `vision_analyze`
- [x] **T2** Write the bloodshot film source (2D motion, screenshots as `Scene.images`, real track as `AudioClip`).
  - from: §3 | done when: `bloodshot verify` returns CLEAN | verify: `./scripts/bloodshot verify <film>`
- [x] **T3** Render stills, inspect them, then render the 1080p60 film to `docs/media/`.
  - from: §3 | done when: the MP4 exists, decodes, and has a real audio stream | verify: `ffprobe`
- [x] **T4** Rewrite `README.md` as the showcase (hero, film, screenshots, Blood section, features, quickstart, citation, support).
  - from: §1 | done when: every image and film path resolves | verify: relative-path check
- [x] **T5** Fetch canonical `LICENSE`, `CONTRIBUTING.md`, `Terms-of-Service.md`, `Privacy-Policy.md`, and `license-sync.yml`; commit them untouched.
  - from: §3 constraints | done when: `cmp` against canonical is byte-identical | verify: `curl ... | cmp - LICENSE`
- [x] **T6** Write `docs/social-launch-plan.md`.
  - from: §1 | done when: every post fits its platform's limit and links resolve | verify: character counts
- [x] **T7** Set repo description + topics via `gh repo edit`.
  - from: §3 | done when: `gh repo view` shows them | verify: `gh repo view --json description,repositoryTopics`
- [x] **T8** Run gates (`blood check/lint/test` on the worktree, opsec-gate, pqc-gate, gitleaks), open PR.
  - from: §3 | done when: all pass locally and the PR is open | verify: gate output

## 6. Verification

- `./scripts/bloodshot verify <film>` — required: CLEAN.
- `ffprobe docs/media/local-ai-gen-dj-promo.mp4` — required: h264 1920x1080 60fps, aac stereo 48k, ~30s.
- `~/.local/blood/blood check && lint && test` in the worktree — required: all pass (33 tests baseline).
- `node .github/scripts/opsec/opsec-gate.mjs --staged` and `python3 .github/scripts/opsec/pqc-gate.py .` — required: pass.
- `gh repo view --json description,repositoryTopics` — required: populated.
- PR open against `main` with What changed / Why / How verified.

## 7. Open Decisions

- Film visual style (kinetic type palette, screenshot treatment) — settled by inspecting rendered
  stills at T3; if the look fails, fall back to an ffmpeg slideshow.
- Whether the README should embed the MP4 inline — GitHub README strips `<video>` tags from
  unknown sources; the film will ship as a file in `docs/media/` linked from the README, with a
  GIF or animated preview only if the MP4 does not render usefully.

## Closeout evidence (2027-01-02)

- Screenshots: 6 PNGs at 2× DPR in `assets/screenshots/` (3200×2000 hero; 2880×1800 full; 1600×1000 modals/prompt-filled), each vision-verified against the live app at `127.0.0.1:8421` (scratch `web-demo` copy + real library, 35 tracks).
- Film: `bloodshot verify gen_dj_promo` → **CLEAN (1800 frames, 0 findings)** after (a) `image_clipped` with full-canvas clip for sliding cards, (b) fixed `gain_db: -4.5` on the real generated score (true peak +1.54 dBTP → −3.4 dBTP), (c) rewriting the beat bar pulse from `sin(π·phase)` to a 140 ms smoothstep rise + decay so no motion reverses at the beat wrap.
- Render: 1080p60 master (2m44s), web encode 1080p30 6.5 MB in `docs/media/local-ai-gen-dj-promo.mp4`; `qa --video --check-audio` → `passed: true` (audio −20.1 LUFS / −3.4 dBTP; A/V Δ 15 ms). `--strict-health` flags only intentional card-hold freezes.
- README: full rewrite, Blood-first hook, §3 support block after the overview, §2 BibTeX citation, all 16 relative links/images and 6 anchors resolve.
- Legal: LICENSE, CONTRIBUTING.md, Terms-of-Service.md, Privacy-Policy.md, LICENSE-OPEN-FAIR-SHARE.md, CONTRIBUTING-OPEN.md, `.github/workflows/license-sync.yml` fetched via curl and verified byte-identical (`cmp`) to canonical; FUNDING.yml copied from main checkout.
- Social: `docs/social-launch-plan.md` — X thread (269/280), Bluesky (298/300), Telegram (280/280), LinkedIn, Mastodon, Reddit ×2, HN Show, Discord, YouTube Short, calendar, rules.
- DOX: root `llms.txt` (showcase bullet + `docs/` and `assets/` index entries), new `docs/llms.txt`.
- Gates: `blood check` ok, `blood lint` 0 findings, `blood test` 33/33, `blood build` ok; `opsec-gate --staged` PASS on pre-existing tree; staged opsec over the full change set: PASS (0 findings / 29 rules) after operator ruling — one exact `allowPatterns` entry for the CA AG CCPA address (negative-probed) and SHA-pinning `checkout@v4` in license-sync.yml (see task record).
- Not done: repo description/topics (`gh repo edit`) — remote write, left for operator; social posts not posted.
