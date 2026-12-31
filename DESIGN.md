---
name: Rakkio
description: A giant wooden board on a dark stage, with every tool in one quiet panel on the right.
colors:
  stage: "#0e1013"
  spotlight: "#181c22"
  panel: "#13161b"
  lifted: "#1b212a"
  row: "#222833"
  cell: "#2e3643"
  seam: "#1f242c"
  control: "#3a4350"
  ivory: "#f1ede4"
  muted: "#98a2b3"
  gold: "#e5a93c"
  gold-hover: "#f0ba56"
  ink: "#111317"
  danger: "#ff7b73"
  board-light: "#e6dfd1"
  board-dark: "#8c6a4a"
  eval-white: "#ece8df"
  eval-black: "#1c1f24"
  best-arrow: "#0f9f68"
  label-book: "#d3a87a"
  label-best: "#4fd18b"
  label-great: "#94acff"
  label-good: "#5fc8d4"
  label-meh: "#f0d24f"
  label-bad: "#ff9b4a"
  label-blunder: "#ff7b73"
typography:
  wordmark: { fontFamily: Inter, fontSize: 18px, fontWeight: 600 }
  body: { fontFamily: Inter, fontSize: 14px, fontWeight: 400 }
  section-title: { fontFamily: Inter, fontSize: 13px, fontWeight: 500 }
  caption: { fontFamily: Inter, fontSize: 12px, fontWeight: 400 }
  move-display: { fontFamily: JetBrains Mono, fontSize: 24px, fontWeight: 600 }
  eval-display: { fontFamily: JetBrains Mono, fontSize: 20px, fontWeight: 600 }
  move: { fontFamily: JetBrains Mono, fontSize: 14px, fontWeight: 400 }
  line: { fontFamily: JetBrains Mono, fontSize: 13px, fontWeight: 400 }
rounded:
  sm: 4px
spacing:
  panel-x: 20px
  section-y: 12px
  row-gap: 4px
---

# Design System: Rakkio

## Overview

The board is the product, so it gets the room. On desktop a stage fills everything left of a single 392px panel. There is no left sidebar. The panel holds the wordmark, tabs, analysis and credits, and it separates content with 1px seams instead of cards.

## Colors

- **Stage and panel:** the stage is `stage` with a radial spotlight from `spotlight`. The panel is flat `panel` with one `seam` line on its edge.
- **Surface steps:** `lifted` marks the top engine line and pressed controls, `row` the active tab and move row, `cell` the active move.
- **Gold:** reserved for the primary button, the current selection, the main evaluation and focus rings.
- **Board:** ivory and oak squares. The last move is tinted `rgba(229, 169, 60, 0.34)`. The best-move arrow is the only green on the board.
- **Move labels:** each label has one tone, defined in `src/lib/labels.ts`. It is the fill behind `ink` text in the verdict badge and the text color in the move list. Both uses must stay at 4.5:1 or better; `labels.test.ts` enforces this. Always show the word next to the color.

## Typography

Inter sets the interface. JetBrains Mono is only for moves, evaluations, percentages, counters and PGN text, always with tabular numbers. Nothing in the panel is smaller than 11px, except the footer on screens under 360px. Section titles are sentence case, with no small label above them.

## Layout

- **Board size:** `min(max(100dvh - 150px, 300px), stage width - gutter - 22px, 780px)`. That is 750px at 1440×900 and 650px at 1280×800.
- **Steady board:** the board size depends only on the viewport, never on panel content. Keep it that way.
- **Board column:** player bars (36px), the board with its 22px evaluation bar, and the transport row (44px) share one width.
- **Desktop (1024px and up):** the page is locked to the viewport height. The move list takes the remaining panel height and scrolls inside itself.
- **Narrow screens:** the board spans the width and the panel follows below. The move list is capped at 320px and scrolls inside itself.

## Elevation

Only the board casts a shadow: `0 24px 60px rgba(0, 0, 0, 0.65)`. The panel uses surface steps and seams.

## Components

- **Tabs:** three equal 36px buttons. The active one uses `row`.
- **Verdict:** move, filled label badge and gold evaluation on one line, win-chance change on the next. Both lines have fixed heights so stepping does not shift the panel.
- **Engine lines:** three 28px rows: rank, score, continuation. Rank 1 uses `lifted`. The played move gets a check and the word "Played".
- **Win-chance timeline:** 72px chart with a dashed 50% line, an ivory curve and a gold line at the current move. Dots mark bad moves and blunders, and matching jump buttons appear only when there are some.
- **Accuracy strip:** one 40px row that expands to a count of each label per side.
- **Move list:** 30px rows with a number column and two equal move columns.
- **Primary button:** 44px, `gold` with `ink` text. One per view.
- **Delete button:** outline only, separate from the row's open action.
- **Progress:** a 2px gold line on the header seam plus `24/33 · Stop`. Neither changes the header height.
- **Icons:** inline SVG with rounded 1.75 strokes.

## Do's and Don'ts

- Do put new tools in the right panel.
- Do keep each section flat and split it with a seam.
- Don't add a left sidebar, nested cards, gradient text, glows, emoji icons or a colored stripe on one side of a box.
- Don't let anything in the panel resize or move the board.
- Don't use gold for decoration.
