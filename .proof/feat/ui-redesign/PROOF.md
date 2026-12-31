## ✅ Proof

**Verification level:** 2 - Standard - a redesign across many user-facing screens, with no change to the engine or scoring.

### Tasks
| Task | Result |
|---|---|
| Warm light chess club look | ✅ Parchment surfaces, espresso text, wood-framed walnut and maple board with coordinates on the frame, matching text selection, cursor, focus rings and scrollbars |
| Typography | ✅ Newsreader for headings, Commissioner for controls, JetBrains Mono only for moves, scores and PGN |
| Move labels | ✅ Seven distinct badges, each at 4.5:1 contrast or better |
| Board, arrow, flip and keyboard | ✅ All keys, the arrow toggle and both ways to flip work |
| PGN input | ✅ Sample game, clear, and messages for empty and invalid games work |
| Stockfish review | ✅ Runs from its own separate file, shows progress and three lines per position, and stops on request |
| Timeline | ✅ Clicking the chart or a big-moment marker jumps to that move |
| Saved reviews | ✅ A review survives a page reload, reopens, and can be deleted |
| Footer links | ✅ All four links are visible with the right addresses |
| Phone and desktop widths | ✅ No sideways scrolling at 1440, 1280, 1024, 390 or 320 pixels wide |

### Tests
- All 34 automated tests pass: the 26 that existed, plus 8 new ones.
- The new tests check that each label's text is readable on its badge, and that no two badges share a background color.
- All 31 checks in a real browser pass on the final build, with no browser errors. They used the real engine, the sample game and a short game containing a blunder.

### UI changes
| Before | After |
|---|---|
| ![Before, reviewed game on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-desktop-review.png?raw=true) | ![After, reviewed game on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-review.png?raw=true) |
| ![Before, start screen on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-desktop-start.png?raw=true) | ![After, start screen on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-start.png?raw=true) |
| ![Before, saved reviews on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-desktop-saved.png?raw=true) | ![After, saved reviews on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-saved.png?raw=true) |
| ![Before, reviewed game on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-mobile-review.png?raw=true) | ![After, reviewed game on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-mobile-review.png?raw=true) |
| ![Before, start screen on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-mobile-start.png?raw=true) | ![After, start screen on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-mobile-start.png?raw=true) |
| ![Before, saved reviews on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/before-mobile-saved.png?raw=true) | ![After, saved reviews on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-mobile-saved.png?raw=true) |
| Not captured | ![After, game with a blunder on desktop](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-blunders.png?raw=true) |
| Not captured | ![After, game with a blunder on phone](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-mobile-blunders.png?raw=true) |
| Not captured | ![After, review in progress](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-progress.png?raw=true) |
| Not captured | ![After, invalid PGN message](https://github.com/danarrigo/rakkio/blob/4d16f772da0075e47bd58108c4f65ddb8ef77f06/.proof/feat/ui-redesign/after-desktop-error.png?raw=true) |

- **Reviewed game:** the board leads, with the timeline under it and lines, accuracy and moves on one sheet beside it.
- **Start screen:** a clear heading and PGN box replace the boxed form.
- **Saved reviews:** a plain ruled list replaces the nested cards.
- **Blunder game:** the solid red badge stands apart from every other label.
- **In progress:** a bar under the header fills as positions finish.
- **Invalid PGN:** the message sits directly under the box.

### Checks
| Check | Command | Result |
|---|---|---|
| Build | `npm run build` | ✅ Passed |
| Lint | `npm run lint` | ✅ Passed |
| Typecheck | `npm run typecheck` | ✅ Passed |
| Tests | `npm test` | ✅ 34 of 34 passed |

### Files changed
- `src/app/layout.tsx` — new fonts and light browser theme
- `src/app/globals.css` — color palette, wood frame, browser surfaces
- `src/components/RakkioApp.tsx` — page layout, header, controls, empty state
- `src/components/ReviewBoard.tsx` — new framed board
- `src/components/EvalBar.tsx` — evaluation bar
- `src/components/EvalTimeline.tsx` — timeline with grid, hover readout and markers
- `src/components/EngineLinesPanel.tsx` — selected move and top three lines
- `src/components/SummaryStrip.tsx` — accuracy and label counts
- `src/components/MoveList.tsx` — two-column move list
- `src/components/PgnInputPanel.tsx` — PGN form
- `src/components/SavedReviewsPanel.tsx` — saved reviews list
- `src/components/LabelBadge.tsx`, `Icon.tsx`, `ErrorNote.tsx` — new shared pieces
- `src/lib/labels.ts` — badge colors only
- `src/lib/__tests__/labels.test.ts` — new badge tests

### Check it yourself
1. Check out `feat/ui-redesign`, then run `npm install` and `npm run dev`.
2. Open `http://localhost:3000` and press **Review game**. The bar under the header should fill.
3. Use the left and right arrow keys, Home, End and F.
4. Click the orange dot on the timeline. The board should jump to that move.
5. Reload, open **Saved**, reopen the game, then delete it.
6. Narrow the window to phone width. Nothing should scroll sideways.

### Not verified & risks
- Only tested in Chromium, not Safari, Firefox or a physical phone.
- The footer links were checked for the right address, not opened.
- Reviews are time-limited per position, so a borderline move can change label between runs. In the sample game, 9... b5 came out as Meh in some runs and Bad in others. The engine settings are unchanged from `main`.
- On a phone the PGN box sits below the board, so after pressing **Review game** you scroll up to see the board. The order is the same as before.

### Decisions & assumptions
- Stepping through moves now scrolls only the move list. Before, it could also pull the whole page away from the board on a phone.
- An error message now disappears once you edit the PGN.
- The Review tab now shows a short prompt when no game is loaded.
- No packages were added, and the engine, scoring, label thresholds and saved-data format are untouched.

### Links
- Branch: `feat/ui-redesign`
- Commit: `4d16f772da0075e47bd58108c4f65ddb8ef77f06` (screenshots; the redesign itself is `7293e763593dcbfa15ff180f97b073d4432d6a90`)
- PR: pending
- CI: none configured
