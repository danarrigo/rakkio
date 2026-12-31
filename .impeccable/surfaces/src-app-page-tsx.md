---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/components/RakkioApp.tsx"]
---

# Surface Brief: Rakkio Analysis Desk

- **Scope:** Primary game review route (`src/app/page.tsx`, `src/components/RakkioApp.tsx` and child components).
- **Visitor mode:** Operate.
- **Audience & job:** Serious chess improvers and club players (1600–2200+ Elo) stepping through finished games right after play, comparing moves against Stockfish 19 (`MultiPV 3`) lines, checking win-chance swings, and managing saved reviews in IndexedDB.
- **Constraints:** Preserve every Step 1 capability (Stockfish 19 lite single-threaded kept separate under `public/engine/` with GPL-3.0 + source links, `MultiPV 3`, Lichess win-chance formula + 7 labels, 3,865 CC0 openings, IndexedDB saved reviews, keyboard shortcuts `ArrowLeft`/`ArrowRight`/`Home`/`End`/`F`). No new npm dependencies.

## Direction contract

**THESIS:** An uncluttered championship match stage where a giant warm oak-and-ivory board (~740px on 1440×900, filling the viewport height) commands the center of an open obsidian stage, with all secondary tools consolidated into ONE quiet panel on the right—refusing both three-column clutter and shrunken half-width boards.

**OWN-WORLD:** Matte obsidian stage (`#0e1013` with subtle `#181c22` radial spotlight behind the board), one recessed dark panel on the right (`#13161b`, separated by a single 1px `#1f242c` border), warm oak-and-ivory tournament board (`#e6dfd1` light / `#8c6a4a` dark), warm gold (`#e5a93c`) strictly for primary actions, active selection, and eval emphasis, high-contrast semantic move badges (`book`, `best`, `great`, `good`, `meh`, `bad`, `blunder`), `Inter` for crisp UI and `JetBrains Mono` strictly for moves, evals, and PGN with `tabular-nums`.

**STORY:** A 1600–2200+ player pastes a PGN or reopens a saved game from the single right-hand panel, watches Stockfish 19 stream evaluations while the giant board stays rock-steady on stage, steps rapidly with arrow keys, clicks turning points on the win-chance timeline, and compares their move directly against the top 3 engine lines.

**FIRST VIEWPORT:** Two-zone desktop workspace with ZERO left sidebar: (1) Dominant open obsidian stage (`flex-1`) centering a giant ~720–760px oak-and-ivory board with a flush 22px vertical eval bar on its left edge, slim top/bottom player bars with accuracies, and a minimal transport row (`|<`, `<`, `>`, `>|`, ply counter, `Best arrow`, `Flip`) tucked right below the board; (2) ONE calm right-hand panel (`380–400px` wide) housing the Rakkio wordmark, slim segmented tabs (`Review` | `Paste PGN` | `Saved (N)`), live progress/Stop status when analyzing, and inside `Review`: selected move verdict + win-chance delta, Top 3 (`MultiPV 3`) lines, compact clickable win-chance timeline with big-moment markers, scrollable 2-column move ledger, and a quiet single-line GPL-3.0 + Lichess CC0 footer at the bottom. On narrow screens/mobile, stacks cleanly with the full-width board on top and the unified panel directly below, zero horizontal overflow.

**FORM:** Arena Stage Spotlight (candidate 1 of Round 1 grounded list — `IMPECCABLE’S PICK`, user-steered to consolidate all flanking tools into one uncluttered right-hand panel while maximizing the centered board), code-led adapted from `.impeccable/mocks/decision/pick-r1.html`, `seed:850b8738eff4abc2`.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
