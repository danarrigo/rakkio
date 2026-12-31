# Proof Report — Rakkio Step 2: "Why?" Move Explanations Without AI

## Verification level
Level 2 Standard — Core tactical/positional explanation engine, counterfactual Stockfish verification, interactive Why? UI, unit tests, and 100-mistake benchmark harness.

## Tasks

| Requirement | Status | Notes |
| --- | --- | --- |
| **Why?** button on `meh`, `bad`, and `blunder` moves in the right panel without moving or resizing the board, with immediate best vs. refutation preview and clean return to game move | Done | Added compact `Why?` toggle in `MoveVerdict`, `WhyPanel` inside the 384px right panel, and `BoardStage` preview mode. Verified `0px` board shift/resize (`712x712` at `(181, 46)`) before Why?, after Why?, and while previewing continuations. |
| Modular explanation engine under `src/lib/explain/` using `chess.js` and `EngineAnalyzer` (zero new npm dependencies) | Done | Added `types.ts`, `board-utils.ts`, `tactics.ts`, `counterfactual.ts`, `positional.ts`, `follow-up.ts`, `sentence.ts`, and `index.ts`. Zero changes to `package.json` or `package-lock.json`. |
| Tactical detectors (hanging piece, lost defender, fork, pin/skewer, checkmate threat) with PV verification | Done | All 5 tactical classes implemented strictly from legal board state and Stockfish PV verification. |
| Counterfactual proof gate via Stockfish (`MultiPV 2` or UCI `searchmoves`) | Done | Verifies every tactical claim before emission; rejects unverified claims when multiple unrelated refutations exist. |
| Slow / positional mistakes (~20-ply Stockfish rollout, concrete board diffs, earliest-ply walkback) | Done | Extends both played and best futures up to 20 plies, compares material balance, passed pawns created/allowed, king safety, trapped/passive pieces, and pawn structure, and walks back to the earliest ply where the weakness began. |
| Real-game follow-up scanning | Done | Scans subsequent actual game moves for immediate punishment or later exploitation of the target square/piece, mate, or passed pawn, with a jump link in the UI. |
| JSON-serializable `ExplanationFacts` + plain-English sentence renderer + honest fallback | Done | Produces structured `ExplanationFacts` (version 1) ready for Step 3 and renders direct plain-English sentences strictly from facts, falling back cleanly to win-chance/eval swing when no deeper motif passes proof. |
| Memory cache and IndexedDB persistence (backward-compatible with Step 1 reviews) | Done | Cached per `${reviewId}:${ply}` in memory and persisted on `MoveAnalysis.explanation` via `saveMoveExplanation`. Reloaded saved review displayed cached explanation in 89ms. |
| Performance within 30s budget per mistake | Done | 100-mistake Node benchmark measured 159ms average, 318ms p95, and 367ms max per mistake. |
| Thorough Vitest unit tests under `src/lib/__tests__/` | Done | Added 20 tests in `explain.test.ts` and expanded `storage.test.ts` (63/63 total tests passing). |
| 100-mistake real-games fixture + Node CLI benchmark (`scripts/eval-explanations.mjs`) | Done | Added `scripts/fixtures/mistakes-100.json` (100 real `meh`/`bad`/`blunder` mistakes across 19 classic games), `scripts/node-stockfish.mjs`, and `scripts/eval-explanations.mjs`. |

## Tests

- **Total:** 7 test files, 63 tests passed, 0 failed (`npm test`, 1.99s).
- **New/updated test coverage:**
  - `src/lib/__tests__/explain.test.ts` (20 tests): hanging piece, lost defender (removed, blocked, overloaded), fork, pin, skewer, forced checkmate threat, counterfactual rejection with multiple unrelated refutations, `searchMoves` exclusion when `MultiPV 2` is unavailable, slow-mistake rollout + walkback (`material_loss`, `passed_pawn_allowed`, `king_safety`, `trapped_or_passive_piece`, `pawn_structure`, PV extension via engine), real-game follow-up detection, honest fallback rendering, immediate line preview stepping, and JSON round-trip serializability.
  - `src/lib/__tests__/storage.test.ts` (2 tests): Step 1 review backward compatibility (missing `explanation` field) and persisting/reloading `MoveAnalysis.explanation` via `saveMoveExplanation`.
  - Existing Step 1 suites (`labels.test.ts`, `pgn-openings.test.ts`, `review-runner.test.ts`, `uci.test.ts`, `win-chance.test.ts`): all 42 original tests pass unchanged.

## UI changes

| View | Before (`main`) | After (`feat/step-2-why-explanations`) |
| --- | --- | --- |
| Desktop (1440×900) — Review panel on Opera Game `9... b5` | ![Before desktop](https://github.com/danarrigo/rakkio/blob/b716b28d07305ec09d23b65d52ce391b7873a8c7/.proof/feat/step-2-why-explanations/before-desktop.png?raw=true) | ![After desktop](https://github.com/danarrigo/rakkio/blob/b716b28d07305ec09d23b65d52ce391b7873a8c7/.proof/feat/step-2-why-explanations/after-desktop.png?raw=true) |
| Desktop (1440×900) — Tactical explanation (`Mate threat`) + interactive refutation preview (`21. Qxd7+`) on Evergreen Game `20... Nxe7` | *(no Why? panel on `main`)* | ![After desktop tactical preview](https://github.com/danarrigo/rakkio/blob/b716b28d07305ec09d23b65d52ce391b7873a8c7/.proof/feat/step-2-why-explanations/after-desktop-preview.png?raw=true) |
| Mobile (390×844) — Review panel + active refutation preview | ![Before mobile](https://github.com/danarrigo/rakkio/blob/b716b28d07305ec09d23b65d52ce391b7873a8c7/.proof/feat/step-2-why-explanations/before-mobile.png?raw=true) | ![After mobile](https://github.com/danarrigo/rakkio/blob/b716b28d07305ec09d23b65d52ce391b7873a8c7/.proof/feat/step-2-why-explanations/after-mobile.png?raw=true) |

## Checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript check | `npm run typecheck` | Pass (0 errors) |
| Unit tests | `npm test` | Pass (7 files, 63/63 tests in 1.99s) |
| ESLint | `npm run lint` | Pass (0 errors, 0 warnings) |
| Production build | `npm run build` | Pass (`next build` compiled and prerendered cleanly) |
| 100-mistake benchmark | `node scripts/eval-explanations.mjs` | Pass (92.0% coverage, 159ms avg / 367ms max) |

## 100-mistake benchmark results

- **Corpus:** 100 real `meh` (63), `bad` (25), and `blunder` (12) moves across 19 classic chess games (`scripts/fixtures/mistakes-100.json`), evaluated with Stockfish 19 `lite-single` in Node.
- **Deeper-reason coverage:** **92 / 100 (92.0%)** (target >= 70%).
- **Explain runtime per mistake:** **avg 159ms**, **p50 149ms**, **p95 318ms**, **max 367ms** (budget < 30,000ms). Total benchmark wall time including fresh `fenBefore`/`fenAfter` evaluation: 69.7s.
- **Counterfactual proofs:** 10 / 21 tactical candidates passed the counterfactual gate; 11 unverified candidates were rejected so no unverified tactical claim was emitted.
- **Real-game follow-ups attached:** 77 / 100.
- **Pattern breakdown:** `positional`: 82 (`material_loss`: 42, `trapped_or_passive_piece`: 14, `king_safety`: 8, `pawn_structure`: 8, `passed_pawn_missed`: 6, `passed_pawn_allowed`: 4), `hanging_piece`: 6, `eval_swing` (honest fallback): 8, `mate_threat`: 2, `fork`: 1, `pin`: 1.
- **Sample explanations inspected:**
  - `rotlevi-rubinstein-1907` `23. gxh4` (`fork`, 53ms): *"Fork: the rook (Rd2) attacks the queen on e2 and the bishop on b2. Bxb7 avoids it."* — accurate (Rubinstein's `23... Rd2` fork).
  - `anderssen-dufresne-1852` `20... Nxe7` (`mate_threat`, 13ms): *"Checkmate threat: Nxe7 allows forced mate in 4 starting with Qxd7+. Kd8 avoids it."* — accurate (Evergreen Game forced mate in 4).
  - `anderssen-dufresne-1852` `17. Nf6+` (`hanging_piece`, 8ms): *"Hanging piece: Nf6+ leaves the knight under-defended on f6, where Black takes it with gxf6. Ng3 was better."* — accurate.
  - `anderssen-kieseritzky-1851` `17. Nd5` (`pin`, 15ms): *"Pin: Nd5 puts the pawn on b2 in a pin against the rook on a1, exploited by Qxb2. d4 was better."* — accurate.
  - `morphy-opera-1858` `6... Nf6` (`positional:king_safety`, 156ms): *"King safety: Nf6 leaves Black's king stuck in the center after Qb3. Qd7 kept the king safer."* — accurate.
  - `spassky-fischer-1972-g6` `20... d4` (`eval_swing`, 167ms): *"20... d4 drops 5.5 win-chance points (+0.5 to +1.1) against f4. Qd6 was better."* — honest fallback when no deeper single motif passes proof.
  - **Honest accuracy note:** Because the corpus uses classic master games where many mistakes are subtle `meh` moves (63/100) rather than raw one-move blunders, 82% fall into positional rollouts; in sharp tactical positions where Stockfish's depth-10 rollout fluctuates on quiet moves (such as `4... Bxf3` in the Opera Game), the earliest-ply walkback occasionally cites a deep horizon capture rather than the opening-phase strategic reason. Tactical detections that passed the counterfactual gate were consistently factual.

## Files changed

- `src/lib/explain/types.ts` — JSON-serializable `ExplanationFacts` and tactical/positional/counterfactual types.
- `src/lib/explain/board-utils.ts` — Pure `chess.js` board geometry, ray alignment, attack/defense, SEE, and PV replay helpers.
- `src/lib/explain/tactics.ts` — Legal board-state detectors for mate threat, fork, pin/skewer, lost defender, and hanging piece.
- `src/lib/explain/counterfactual.ts` — Stockfish counterfactual proof gate using `MultiPV 2` or UCI `searchmoves`.
- `src/lib/explain/positional.ts` — ~20-ply rollout, concrete board-feature diffs, earliest-ply walkback, and board preview stepping.
- `src/lib/explain/follow-up.ts` — Real-game subsequent-move scanner for immediate or later exploitation.
- `src/lib/explain/sentence.ts` — Deterministic plain-English renderer strictly from `ExplanationFacts` with honest fallback.
- `src/lib/explain/index.ts` — `explainMove` orchestrator, `buildImmediateLines`, and `isExplainableMove`.
- `src/lib/stockfish-client.ts` — Added UCI `searchMoves` support and MultiPV clamping to `AnalyzeOptions` and `StockfishWorkerClient`.
- `src/lib/types.ts` — Added optional `explanation?: ExplanationFacts` to `MoveAnalysis`.
- `src/lib/storage.ts` — Added `saveMoveExplanation` helper for backward-compatible IndexedDB persistence.
- `src/components/WhyPanel.tsx` — Compact light-mode right-panel explanation drawer with immediate best vs. refutation interactive line preview.
- `src/components/MoveVerdict.tsx` — Added compact `Why?` button on `meh`, `bad`, and `blunder` moves.
- `src/components/BoardStage.tsx` — Added non-shifting continuation preview rendering (position, highlight, next-move arrow, eval).
- `src/components/RakkioApp.tsx` — Wired dedicated explanation worker, memory + IndexedDB cache, line preview state, and Escape/arrow keyboard controls.
- `src/lib/__tests__/explain.test.ts` — 20 Vitest unit tests covering all detectors, counterfactuals, rollouts, follow-ups, sentences, and fallbacks.
- `src/lib/__tests__/storage.test.ts` — Added IndexedDB explanation persistence and Step 1 backward-compatibility test.
- `scripts/node-stockfish.mjs` — Node UCI adapter around `stockfish-19-lite-single.js`.
- `scripts/eval-explanations.mjs` — 100-mistake Node benchmark harness measuring coverage, latency, and sample outputs.
- `scripts/fixtures/mistakes-100.json` — 100 real `meh`/`bad`/`blunder` mistakes across 19 classic chess games.

## Check it yourself

1. Run `npm install && npm run dev`, open the app, and click **Try sample game (Opera Game)** (or paste the Evergreen Game PGN).
2. Click any `meh`, `bad`, or `blunder` move (e.g., `9... b5` in the Opera Game or `20... Nxe7` in the Evergreen Game) and click **Why?**.
3. Verify the **After `<move>`** refutation line and **Best line** appear immediately, click any move chip to step through the continuation on the board without the board shifting, and click **Back to ...** (or press `Escape`) to return to the game move.
4. Refresh the page, open the **Saved** tab, reopen the game, and click **Why?** on the same move to confirm the cached explanation loads immediately from IndexedDB.
5. Run `npm run typecheck && npm test && npm run lint && npm run build && node scripts/eval-explanations.mjs`.

## Not verified & risks

- Browser verification was run against headless Chromium on desktop (1440×900) and mobile (390×844); Safari/Firefox Web Worker behavior was not manually tested in this environment.
- Dedicated `explainEngineRef` spawns a second lightweight Stockfish 19 lite-single Web Worker (~1.8 MB WASM, 32 MB hash) lazily on the first **Why?** click so explanations never collide with an in-progress review; on very low-RAM mobile devices, two workers active concurrently during a review could increase memory pressure until review finishes or unmount.
- Positional walkback relies on depth-10 Stockfish `lite-single` rollouts (`200ms` per extension) to stay well within latency budgets; deep horizon tactical noise in sharp positions can occasionally attribute a subtle mistake to a downstream material or structure shift.

## Decisions & assumptions

- Used a dedicated lazy `StockfishWorkerClient` (`explainEngineRef`) for `Why?` queries so users can click **Why?** even while a full game review is still running without UCI message interleaving.
- Used `MultiPV 2` directly from Step 1's cached depth-13 `evalAfter` when testing single-move counterfactuals (falling back to UCI `searchmoves` exclusion when multiple captures target the same square or `MultiPV 2` is absent), keeping average explanation time at 159ms.
- Stored `explanation?: ExplanationFacts` directly on `MoveAnalysis` inside the existing IndexedDB `reviews` store (`DB_VERSION = 1`) so all previously saved Step 1 reviews remain 100% compatible with zero migration.

## Links

- Branch: `feat/step-2-why-explanations`
- Proof screenshots commit SHA: `b716b28d07305ec09d23b65d52ce391b7873a8c7`
- PR: pending
- CI: none configured
