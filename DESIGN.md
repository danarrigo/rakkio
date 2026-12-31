---
name: Rakkio
description: A giant maple-walnut board with tournament cburnett pieces on a crisp light studio stage, paired with one uncluttered white panel on the right.
colors:
  stage: "#f6f6f7"
  panel: "#ffffff"
  inset: "#f4f4f5"
  lifted: "#f0f0f3"
  row: "#ececf0"
  cell: "#e2e2e8"
  seam: "#e4e4e7"
  control: "#d4d4d8"
  ivory: "#09090b"
  muted: "#52525b"
  subtle: "#71717a"
  accent: "#18181b"
  accent-hover: "#27272a"
  ink: "#ffffff"
  danger: "#dc2626"
  board-light: "#ede0cc"
  board-dark: "#a37b58"
  board-notation-light: "#fbf6ec"
  board-notation-dark: "#6e4e34"
  eval-white: "#ffffff"
  eval-black: "#27272a"
  best-arrow: "#15803d"
  label-book: "#5d4037"
  label-best: "#157347"
  label-great: "#1d4ed8"
  label-good: "#0b657d"
  label-meh: "#785a00"
  label-bad: "#a84400"
  label-blunder: "#be123c"
typography:
  wordmark: { fontFamily: Inter, fontSize: 15px, fontWeight: 600 }
  body: { fontFamily: Inter, fontSize: 13px, fontWeight: 400 }
  section-title: { fontFamily: Inter, fontSize: 12px, fontWeight: 500 }
  caption: { fontFamily: Inter, fontSize: 11px, fontWeight: 400 }
  move-display: { fontFamily: JetBrains Mono, fontSize: 18px, fontWeight: 600 }
  eval-display: { fontFamily: JetBrains Mono, fontSize: 14px, fontWeight: 600 }
  move: { fontFamily: JetBrains Mono, fontSize: 13px, fontWeight: 400 }
  line: { fontFamily: JetBrains Mono, fontSize: 12px, fontWeight: 400 }
rounded:
  sm: 6px
  md: 8px
spacing:
  panel-x: 20px
  section-y: 14px
  row-gap: 4px
---

# Design System: Rakkio

## Overview

The board leads. On desktop a `#f6f6f7` studio stage centers the board with its flush 18px evaluation bar and full-width 48px win-chance timeline beneath it, paired with one 384px `#ffffff` panel on the right. There is no left sidebar.

## Colors

- **Surfaces:** `#f6f6f7` stage, `#ffffff` panel separated by a 1px `#e4e4e7` seam, `#f4f4f5` inset tracks and inputs, `#f0f0f3` hover/lifted rows, `#ececf0` active move row, `#e2e2e8` active move cell.
- **Primary action:** `#18181b` fill with `#ffffff` text (`#27272a` hover).
- **Board:** `#ede0cc` light and `#a37b58` dark squares with Lichess `cburnett` SVG pieces, `rgba(234, 179, 8, 0.3)` last-move tint, and `#15803d` best-move arrow.
- **Move symbols:** seven circular SVG badges (`MoveSymbol`) with `#ffffff` glyphs over distinct saturated fills in `src/lib/labels.ts`. Every label meets at least 4.5:1 contrast with white glyphs and on all three panel surfaces, enforced by `labels.test.ts`.

## Typography

Inter sets all UI controls and headings. JetBrains Mono sets moves, evaluations, percentages, counters, and PGN text with tabular numbers.

## Layout

- **Board size:** `min(max(100dvh - 188px, 300px), 100cqw - gutter - 18px, 760px)`.
- **Start state:** when no game is loaded, only the clean board shows on the stage (no placeholder timeline box or empty player bars).
- **Review state:** player bars, flush evaluation bar, compact transport row, and full-width interactive timeline sit on the stage; selected move, top-3 lines, expandable accuracy strip, and scrollable move list share the 384px right panel.

## Do's and Don'ts

- Keep all tools in the single right panel; never add a left sidebar.
- Use `MoveSymbol` circular badges in the move list, board destination corner, and summary headers rather than repeating text pills.
- Never render empty placeholder boxes explaining where future elements will appear.
