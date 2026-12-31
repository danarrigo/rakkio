# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Serious chess improvers and club players (1600–2200+ Elo) reviewing finished games for deeper study, typically right after playing on Lichess or chess.com or by pasting a PGN.

## Product Purpose

Rakkio reviews a finished chess game in the browser and explains why bad moves fail. Step 1 delivers a fast, browser-only classic analysis desk where the board, move list, top-3 engine lines (`MultiPV 3`), win-chance labels, evaluation timeline, and IndexedDB-saved reviews sit equally front-and-center. Later steps add verified deterministic "Why?" explanations (Step 2), fact-grounded AI phrasing with plain fallback (Step 3), optional accounts with cross-device Postgres sync and weakness profiles after ~10 games (Step 4), and a one-click browser extension for finished Lichess and chess.com games (Step 5).

## Positioning

Honest, proof-backed mistake explanations (never hallucinated LLM commentary over raw games) paired with plain-spoken move labels (`book`, `best`, `great`, `good`, `meh`, `bad`, `blunder`, plus planned Michelin-star-style tiered "wow" move labels) and zero-friction local browser analysis without forcing login.

## Operating Context

- Primary workspace: classic desktop and mobile web analysis desk built with Next.js, TypeScript, `chess.js`, `react-chessboard`, and Stockfish 19 lite single-threaded in a Web Worker.
- Keyboard-first study workflow (`ArrowLeft`, `ArrowRight`, `Home`, `End`, `F` to flip) alongside clickable move list, evaluation timeline, and big-moment markers.
- Performance target for Step 1: first scores visible within 5 seconds; a 40-move (~80-ply) game fully reviewed within 60 seconds on a normal laptop.
- Offline-capable local persistence via IndexedDB for anonymous sessions; pasting a PGN always remains available even after the Step 5 extension ships.

## Capabilities and Constraints

- Stockfish 19 lite single-threaded (`GPL-3.0`) must remain separate static files under `public/engine/` (never bundled into app JS) with visible links to its license and source code.
- Opening book uses Lichess's public-domain (CC0) opening dataset (`src/data/openings.json`).
- Move classification uses Lichess win-chance conversion with fixed point-loss thresholds: `best` (0), `great` (up to 2), `good` (2–5), `meh` (5–10), `bad` (10–20), `blunder` (>20), plus `book`.
- Top 3 engine lines (`MultiPV 3`) are saved and displayed per position.
- Open product decisions (deferred to later steps): exact naming/rules for tiered star ("wow") moves; AI model and host for Step 3; whether email is required at sign-up for Step 4.

## Brand Commitments

- Name: Rakkio.
- Voice: direct and plain-spoken—matches the casual clarity of `meh`, `bad`, and `blunder`, with no stiff chess-engine jargon and no fluff.

## Evidence on Hand

- Sample game for immediate review: Paul Morphy vs Duke Karl / Count Isouard (Opera Game, 1858) in `src/lib/pgn.ts`.
- 3,865 public-domain Lichess ECO openings in `src/data/openings.json`.
- Real Stockfish 19 lite single-threaded WASM engine (`stockfish` npm package).
- No user testimonials, user counts, or accuracy benchmarks beyond the Step 1 speed target exist; do not invent any.

## Product Principles

- **Classic analysis desk first:** board, move list, and top-3 engine lines share first-class prominence for serious 1600–2200+ study.
- **Plain-spoken honesty over hype:** say what happened and what it cost directly; never pad the interface with motivational fluff or fake precision.
- **Proof before prose:** every label, line, and future explanation is grounded in engine calculation, never guessed.
- **Fast local-first utility:** a pasted PGN starts producing real evaluations in seconds without an account wall.
