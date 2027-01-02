# Social launch plan — Live Local AI Gen DJ

Copy-paste-ready posts for announcing the project. The angle everywhere is the same: **a local AI
music studio written in Blood**, the newly released systems language that is trending right now —
and the proof is a 30-second promo cut in bloodshot, Anomaly's Blood-written film studio, scored by
a track the app generated itself.

Assets to attach (all in the repo):

- `docs/media/local-ai-gen-dj-promo.mp4` — the 30 s promo (1080p30, 6.5 MB). Native upload to X, LinkedIn,
  Bluesky, Reddit (r/LocalLLaMA allows video), Discord. For YouTube, upload as an unlisted Short.
- `docs/media/local-ai-gen-dj-chase-cut.mp4` — **the chase cut**, 30 s (1080p30, 7.8 MB): punch-in zooms on each card and a "MADE BY NBIISH" title that flies at the lens. Different track from the first film, so the two posts do not sound alike.
- `docs/media/promo-contact-sheet.png` and `docs/media/promo-chase-cut-contact-sheet.png` — 4×2 contact sheets; the fallback thumbnails / link previews.
- `assets/screenshots/hero-deck.png` — the hero still for platforms that want one image.

Links:

- Repo: https://github.com/nbiish/local-ai-gen-dj
- Blood: https://github.com/anomalyco/blood
- bloodshot: https://github.com/anomalyco/bloodshot

Posting order and rationale are in the calendar at the bottom. Character counts are shown under
each post; limits are X 280 (standard), LinkedIn 3,000, Bluesky 300, Mastodon 500, Reddit 40,000 title + body.

---

## X / Twitter — launch thread (post 1 of 4)

> I built a local AI music studio in Blood, Anomaly's new language.
>
> Prompt in. A local LLM writes style + lyrics, a local model renders the track, thumbs up/down teaches the next song.
>
> Nothing leaves your network. No key touches disk.
>
> github.com/nbiish/local-ai-gen-dj

(269 chars.) Attach `local-ai-gen-dj-promo.mp4`.

## X — reply 2

> The whole thing is Blood. Server, job queue, schema engine, 33 tests. One `blood build` → a native binary, no runtime, no GC.
>
> Every fallible call declares `needs` and `fails`; the compiler refuses a function that touches a secret without the capability.

(259 chars)

## X — reply 3

> The 30-second promo was cut in bloodshot — Anomaly's Blood-written film studio. A Blood app, marketed by a Blood film tool, scored by a track the app generated.
>
> github.com/anomalyco/bloodshot

(197 chars)

## X — the chase cut (standalone, D4.5)

> Second cut. Punch-ins on the beat, and the title comes at you.
>
> Same Blood-written app. Different track it generated itself.
>
> github.com/nbiish/local-ai-gen-dj

(157 chars.) Attach `local-ai-gen-dj-chase-cut.mp4`.

## X — reply 4

> Local, LAN, or Both (split-host): music model on the GPU box, LLM on your laptop. Keys resolved in memory by pqc-secrets. Loopback-only server, CSP `script-src 'self'`.
>
> Add a new HuggingFace music model in one file:
> github.com/nbiish/local-ai-gen-dj

(250 chars)

---

## LinkedIn

> I built a local AI music generation studio, and I built it in Blood.
>
> Blood is the new self-hosting systems language the Anomaly team shipped a few weeks ago — native and WASM targets, no garbage collector, typed effects. It is trending hard right now, and the honest question for any new language is "what is it like to ship something real in it?"
>
> So here is something real. Live Local AI Gen DJ drives Unsloth Studio instances on your own machines: you type a prompt, a local LLM drafts style and lyrics to a researched HuggingFace schema, a local music model renders the track, and thumbs up / down feeds the next draft. It runs Local, LAN, or split across two machines — GPU box for the music model, laptop for the LLM. API keys are resolved in memory by pqc-secrets and never touch disk. The server binds loopback only and serves a strict CSP.
>
> What Blood bought the project:
>
> • One `blood build` → a native binary with no runtime to pin.
> • Effects in the type: every fallible call declares `needs` / `fails`, so the secrets boundary is enforced by the compiler, not by convention.
> • The test suite (33 tests) runs the same modules that ship, in seconds.
>
> The 30-second promo is attached. It was cut in bloodshot, Anomaly's Blood-written film studio — a Blood app, marketed by a Blood film tool, scored by a track the app generated itself.
>
> Repo: https://github.com/nbiish/local-ai-gen-dj
> Blood: https://github.com/anomalyco/blood
> bloodshot: https://github.com/anomalyco/bloodshot
>
> If you have an Unsloth Studio instance and a HuggingFace music model you like, the model-schema contribution is a single-file PR — details in the README.

(~1,750 chars. Attach `local-ai-gen-dj-promo.mp4`; native video outperforms a YouTube link here.)

---

## Bluesky

> A local AI music studio written in Blood, Anomaly's new language.
>
> Prompt in → local LLM writes style + lyrics → local model renders → thumbs up/down teaches the next song. Local, LAN, or two-machine split.
>
> Promo cut in bloodshot, scored by a track the app made.
>
> github.com/nbiish/local-ai-gen-dj

(298 chars. Attach the MP4.)

---

## Mastodon (fosstodon / techhub style)

> I built a local AI music generation studio in Blood, the new systems language from the Anomaly team, to answer the question every new language gets: what does shipping something real in it look like?
>
> Type a prompt; a local LLM drafts style and lyrics to a researched HuggingFace schema; a local music model renders the track; thumbs up/down feeds the next draft. Runs Local, LAN, or split across two machines (GPU box for music, laptop for the LLM). API keys resolved in memory by pqc-secrets — never on disk. Loopback-only server, strict CSP.
>
> Blood's typed effects mean every fallible call declares what it needs and what it fails on, so the secrets boundary is compiler-enforced. One build, a native binary, 33 tests on the shipping modules.
>
> The 30 s promo was cut in bloodshot (Blood-written film studio), scored by a track the app generated.
>
> https://github.com/nbiish/local-ai-gen-dj

(~790 chars; within the 500-limit if you drop the third paragraph.)

---

## Reddit

### r/LocalLLaMA — title

> I built a local AI music generation studio in Blood (the new Anomaly language) — local LLM writes the prompt, local music model renders, thumbs up/down teaches it. Runs split across two machines. Promo cut in bloodshot, scored by a track the app made.

(245 chars)

### r/LocalLLaMA — body

> **Repo:** https://github.com/nbiish/local-ai-gen-dj
> **Blood:** https://github.com/anomalyco/blood · **bloodshot:** https://github.com/anomalyco/bloodshot
>
> **What it is.** A browser-based studio that drives Unsloth Studio instances on your own machines. Three inputs (General Song Input, Style, Lyrics) in any subset; the LLM expands the General input into schema-compliant Style + Lyrics for the selected music model; the music model renders; thumbs up/down on the finished track feeds the next draft. Queue up to 8 songs; LLM and GPU calls are serialized per instance.
>
> **Split-host.** Point Music Generation at the LAN box with the GPU and the LLM at your laptop, or the reverse. LAN hosts are discovered from `~/.ssh/config` (Host/HostName only).
>
> **Models with researched prompt schemas.** ACE-Music-V1-Flash, ACE-Step 1.5, MiniMax-Music3, YuE2-3B, HeartMuLa, Stable-Audio-3, MiDashengLM-Gen, ControlFoley, plus a generic fallback. Adding one is a single-file PR.
>
> **Secrets.** Resolved in memory by pqc-secrets; settings store the variable name only. Nothing on disk, in logs, or in the browser. Server binds 127.0.0.1 and serves `Content-Security-Policy: default-src 'self'`.
>
> **Why Blood.** One `blood build` → a native binary. Typed effects: every fallible call declares `needs`/`fails`, so the secrets boundary is compiler-enforced rather than conventional. 33 tests run the shipping modules.
>
> **The promo.** 30 s, cut in bloodshot (Anomaly's Blood-written film studio), scored by a track the app generated itself. Every screenshot is the real UI.
>
> Happy to answer questions about what Blood is like to ship in.

### r/programminglanguages, r/ProgrammingLanguages — title

> A real project in Blood (Anomaly's new systems language): a local AI music studio — server, job queue, schema engine, and 33 tests, all Blood

Body: reuse the r/LocalLLaMA body, lead with the **Why Blood** paragraph, and add a short note on
rough edges you hit with a days-old toolchain (keep it factual).

---

## Hacker News — title + first comment

Title (80 chars max):

> Show HN: Live Local AI Gen DJ – a local AI music studio written in Blood

First comment (the Show HN text):

> Repo: https://github.com/nbiish/local-ai-gen-dj
>
> It drives Unsloth Studio on your own machines: a local LLM expands your prompt into style + lyrics for a researched HuggingFace music-model schema, a local music model renders, and thumbs up/down feeds the next draft. Local, LAN, or split across two machines. Secrets via pqc-secrets in memory; loopback-only server with a strict CSP.
>
> I wrote it in Blood (https://github.com/anomalyco/blood) to find out what shipping in a days-old systems language is actually like. Short version: the typed effects (`needs`/`fails` on every fallible call) make the secrets boundary a compiler check, `blood build` gives you a native binary, and the 33-test suite runs in seconds. Longer version and a model-schema contribution guide in the README.
>
> The promo on the README was cut in bloodshot, Anomaly's Blood-written film studio, and scored by a track the app generated.

---

## Discord (Blood / Unsloth / local-LLM servers)

> Built a local AI music gen studio in Blood — the whole server, job queue, and model-schema engine. Local LLM drafts the prompt, local music model renders, thumbs up/down teaches it, split-host across two machines, secrets in memory via pqc-secrets.
> Promo (cut in bloodshot, scored by a track the app made): https://github.com/nbiish/local-ai-gen-dj/blob/main/docs/media/local-ai-gen-dj-promo.mp4
> Repo: https://github.com/nbiish/local-ai-gen-dj

(~430 chars. Check each server's rules on self-promotion first; post in a #showcase / #projects channel.)

---

## YouTube — Short

Upload `local-ai-gen-dj-promo.mp4` as a Short.

Title:

> A local AI music studio written in Blood

Description:

> Type a prompt → a local LLM writes style + lyrics → a local music model renders the track → thumbs up/down teaches the next song. Local, LAN, or split across two machines. Nothing leaves your network.
>
> Written in Blood: https://github.com/anomalyco/blood
> Promo cut in bloodshot (a Blood-written film studio), scored by a track the app generated: https://github.com/anomalyco/bloodshot
>
> Repo: https://github.com/nbiish/local-ai-gen-dj

Tags: `local llm`, `ai music`, `blood language`, `unsloth`, `local ai`, `open source`

---

## Telegram channel (concise)

> Live Local AI Gen DJ — a local AI music studio written in Blood.
> Local LLM writes the prompt, local model renders, thumbs up/down teaches the next song. Local, LAN, or split. No key on disk.
> Promo cut in bloodshot, scored by a track the app made. github.com/nbiish/local-ai-gen-dj

(280 chars; attach the MP4.)

---

## Posting calendar

| Day | Where | What | Why |
|---|---|---|---|
| D0 | X thread, Bluesky, Telegram | Launch post + promo video | Fast platforms first; the video does the explaining. |
| D0 (+2 h) | Reddit r/LocalLLaMA | Title + body, reply to every comment for the first 3 h | The audience that already runs Unsloth; comments drive ranking. |
| D1 | Hacker News (morning US) | Show HN | Weekday morning; be in the comments for 2–3 h. |
| D2 | LinkedIn | Long post + native video | Different audience (engineering managers, indie devs); the "what shipping in a new language is like" angle lands here. |
| D3 | Discord servers | Short showcase post | Conversion, not reach — pick servers you are already a member of. |
| D4 | YouTube Short + Mastodon | Short upload; Mastodon post | The Short keeps working after the launch day. |
| D4.5 | X, Bluesky, Telegram, YouTube Short | **The chase cut** — the second video, with the fly-at-the-lens "Made by Nbiish" | A second, differently-scored cut a few days after the first keeps the launch in feeds without reposting the same asset. |
| D6 | X / Bluesky follow-up | A single "what Blood is like to ship in" post with one honest rough edge | Second wave; the technical-detail post outperforms the launch post. |

## Rules for every post

- Never claim "first" anything. "Written in Blood" is the claim; it is verifiable.
- The promo video is the proof — attach it natively wherever the platform allows; never lead with a bare link.
- Every post links the repo; X/Bluesky/Telegram posts also link Blood so the language-curious have a next step.
- If someone asks what Blood is like, answer with specifics from the **Why Blood** section of the README — no hype.
