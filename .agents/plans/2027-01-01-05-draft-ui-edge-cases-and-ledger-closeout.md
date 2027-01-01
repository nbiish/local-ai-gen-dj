# Plan: Draft UI Edge-Case Polish & Agent Ledger Closeout (PRs #8–#10)

- **Date / UTC Hour:** `2027-01-01-05`
- **Branch:** `fix/draft-ui-edge-cases-and-ledger-closeout`
- **Worktree:** `../local-ai-gen-dj-wt-draft-polish`

## Threat Model & Risk Summary
- **Asset:** User-reviewed Draft state (`state.activeDraft`), UI accuracy for **Generate from Draft** / **Queue Drafted Song** vs. blind **Generate Song**, and durable `.agents/` task/COMMS coordination accuracy.
- **Threat / Failure Mode:**
  1. Clicking **Load Model Example into Inputs** (`loadSchemaExampleBtn`) overwrote `styleInput` and `lyricsInput` without clearing `state.activeDraft`, causing a stale drafted title to attach silently to the model example on Generate.
  2. Clicking **+ Section** (`insertLyricSectionTag`) programmatically mutated `lyricsInput.value` and unchecked `instrumentalToggle` without refreshing the Generate button label.
  3. Clicking **Draft Style & Lyrics (LLM)** while an audio render was already in flight wrote a status message that `setBusy()`'s 1-second timer tick immediately overwrote on the next second.
  4. `.agents/tasks/` and `.agents/comms/2027-01-01-team.md` still showed `verifying` for already-merged PRs #8, #9, and #10.
- **Authority:** Scoped frontend + `.agents/` edits inside isolated worktree off `origin/main`, local Blood + JS + OpSec/PQC gates, PR to `main` pending CI green and explicit operator merge approval.

## Changes
1. **Frontend (`web/app.js`):**
   - `loadSchemaExampleBtn` handler: call `clearActiveDraft()` and `updateGenerateButtonLabel()` after loading model example values.
   - `insertLyricSectionTag`: call `updateGenerateButtonLabel()` after inserting a lyric section header and syncing the instrumental toggle.
   - `state.isDraftingNextSong` + `setBusy()` + `handleDraftWithLlm()`: preserve a visible drafting overlay (`Drafting next song Style & Lyrics... · <activeStage> (<elapsed>s)`) across 1-second timer ticks when drafting while another render is active.
2. **Agent Coordination Closeout (`.agents/`):**
   - Mark task files for PRs #8 (`8ed73a4`), #9 (`61b6369`), and #10 (`f8dfcee`) as `done` with rollout/verification evidence.
   - Update `.agents/comms/2027-01-01-team.md` statuses for PRs #8–#10 to `merged` and append the checkout entry for this branch.
3. **DOX Pass (`llms.txt`):**
   - Verify whether any runtime or API contract changed; leave `llms.txt` unchanged if none changed and report why.
