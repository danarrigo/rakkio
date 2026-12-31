## ✅ Proof

**Verification level:** 2 - Standard - full redesign of the review screen with no change to the chess analysis

### Tasks

| Task | Result |
|---|---|
| Giant centered board, no left sidebar | Done. 750×750px at 1440×900 (it was 520px), 650×650px at 1280×800 |
| One right panel for every tool | Done. 392px wide on desktop, below the board on phones |
| Board never moves | Done. Same position and size while switching tabs, analyzing, showing an error and opening the counts |
| Existing features keep working | Done. Analysis, Stop, top 3 lines, timeline, keyboard keys, arrow, flip, save, reopen, delete and all 4 credit links were checked in a browser |
| Label contrast tests | Done. All seven labels reach at least 4.5:1 |
| `DESIGN.md` and `.impeccable/design.json` | Done |
| No sideways scrolling | Done. Checked at 11 screen sizes, from 320px to 2560px wide |

### Tests

All 42 unit tests pass: the 26 that existed and 16 new ones. The new tests check that all seven move labels exist, are easy to read on every background they appear on, and have clearly different colors.

A browser script also ran the real Stockfish engine at three screen sizes. All 110 of its checks passed, with no browser errors.

### UI changes

| Screen | Before | After |
|---|---|---|
| Start, desktop. The board grew from 520px to 750px. | ![before paste 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-paste-1440x900.png?raw=true) | ![after paste 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-paste-1440x900.png?raw=true) |
| Reviewed game, desktop. The verdict, top 3 lines, timeline and moves share one panel. | ![before review 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-review-1440x900.png?raw=true) | ![after review 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-review-1440x900.png?raw=true) |
| Saved reviews, desktop. A plain list replaces the cards. | ![before saved 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-saved-1440x900.png?raw=true) | ![after saved 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-saved-1440x900.png?raw=true) |
| Blunder, desktop. | Not captured | ![after blunder 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-blunder-1440x900.png?raw=true) |
| Analysis running, desktop. Progress and Stop sit in the panel header. | Not captured | ![after analyzing 1440x900](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-analyzing-1440x900.png?raw=true) |
| Start, 1280×800. The board is 650px. | Not captured | ![after paste 1280x800](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-paste-1280x800.png?raw=true) |
| Reviewed game, 1280×800. | Not captured | ![after review 1280x800](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-review-1280x800.png?raw=true) |
| Label counts open, 1280×800. | Not captured | ![after counts 1280x800](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-counts-1280x800.png?raw=true) |
| Blunder, 1280×800. | Not captured | ![after blunder 1280x800](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-blunder-1280x800.png?raw=true) |
| Saved reviews, 1280×800. | Not captured | ![after saved 1280x800](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-saved-1280x800.png?raw=true) |
| Start, phone. The board is 352px, up from 320px. | ![before paste 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-paste-390x844.png?raw=true) | ![after paste 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-paste-390x844.png?raw=true) |
| Reviewed game, phone. | ![before review 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-review-390x844.png?raw=true) | ![after review 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-review-390x844.png?raw=true) |
| Blunder, phone. | Not captured | ![after blunder 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-blunder-390x844.png?raw=true) |
| Saved reviews, phone. | ![before saved 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/before-saved-390x844.png?raw=true) | ![after saved 390x844](https://github.com/danarrigo/rakkio/blob/1b3a0e65c1c488952e8a2b8e664f584bac4da711/.proof/feat/arena-stage-ui/after-saved-390x844.png?raw=true) |

### Checks

| Check | Command | Result |
|---|---|---|
| Build | `npm run build` | Pass |
| Lint | `npm run lint` | Pass |
| Typecheck | `npm run typecheck` | Pass |
| Tests | `npm test` | Pass, 42 of 42 |

### Files changed

- `src/app/layout.tsx` — Inter font and dark browser colors
- `src/app/globals.css` — colors, board sizing, focus ring, scrollbars
- `src/components/RakkioApp.tsx` — new two-part layout and panel header
- `src/components/BoardStage.tsx` — new: board, player bars, move controls
- `src/components/MoveVerdict.tsx` — new: selected move, label and win-chance change
- `src/components/EngineCredits.tsx` — new: the four credit links
- `src/components/EvalBar.tsx` — slim bar attached to the board
- `src/components/EngineLinesPanel.tsx` — flat three-row list
- `src/components/EvalTimeline.tsx` — compact chart with jump buttons
- `src/components/MoveList.tsx` — scrolls inside itself only
- `src/components/SummaryStrip.tsx` — one row that expands
- `src/components/PgnInputPanel.tsx` — larger text box and gold button
- `src/components/SavedReviewsPanel.tsx` — plain list with outlined Delete
- `src/lib/labels.ts` — one color per label
- `src/lib/__tests__/labels.test.ts` — new: contrast and color tests
- `DESIGN.md`, `.impeccable/design.json` — new: design rules and values

### Check it yourself

1. Check out `feat/arena-stage-ui`, then run `npm ci` and `npm run dev`.
2. Open `http://localhost:3000` in a 1440×900 window. The board should fill most of the height, with one panel on the right.
3. Click **Review game** and watch the counter and gold line in the panel header.
4. Step with the left and right arrow keys, then try Home, End and F.
5. Click the timeline and an orange or red dot. The board should jump to that move.
6. Switch between the three tabs. The board should not move.
7. Reload the page, open **Saved**, and reopen the game.

### Not verified & risks

- Checked only in Chromium. Safari, Firefox and real phones were not tested.
- Long games were not run. The longest game reviewed had 33 half-moves and took about 10 seconds, including a deliberate stop and restart.
- Stockfish works to a time limit, so scores and a few labels vary slightly between runs. The screenshots show separate runs.
- Existing behavior, left alone: Ctrl+F also flips the board, and Alt+Left also steps back a move.
- `npm ci` reports 3 known vulnerabilities in existing packages (2 critical, 1 moderate). No packages were changed.

### Decisions & assumptions

- The board stops growing at 780px, the limit in the task's sizing formula. On a 1920×1080 screen that leaves space around it.
- The sample game has no blunder, so the blunder screenshots use a four-move game with made-up player names.
- The progress counter counts moves (24/33). It used to count positions, which was one more.
- The evaluation bar drops the plus or minus sign to fit its 22px width. The full score is in the panel.
- The old "New review" button is gone because the **Paste PGN** tab does the same job.

### Links

- Branch: `feat/arena-stage-ui`
- Commit: `1b3a0e65c1c488952e8a2b8e664f584bac4da711`
- PR: pending
- CI: none configured
