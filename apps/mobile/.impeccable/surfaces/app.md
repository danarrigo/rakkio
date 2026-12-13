---
version: 1
slug: "app"
primary_target: "app"
related_targets: []
---

# Tidewell Android app

Scope: the whole Android app (Expo Router tree under `app/`). Mode: Operate.

Audience and job: any individual running their day from the phone: check today's plan, quick capture, tick off tasks, browse calendar and projects. Must not feel like the website, busy, generic, or slow to capture.

Constraints: Material 3 structure (nav bar with Today, Calendar, Projects, Notes, More; capture FAB; system Back; edge-to-edge insets; 48dp targets; sp type). Feature parity with apps/web. Light and dark schemes both first-class.

## Direction contract

THESIS: The day read like a tide table: one computed curve of booked load shows when the day runs high and when the water is low enough to work. Refuses the white checkbox list with a purple accent that every to-do app ships.

OWN-WORLD: Chart-ink navy shell (#0E2A3B) over a sea-mist surface; sea #1F5D73 for primary, shallow #8FC7C9 for the curve line, buoy orange #E4572E only for "now" and the capture FAB. Neutrals tinted from the sea, never pure grey or black. Roboto Flex with tabular figures; condensed width for labels and times. On Android this is the system Roboto variable face, with `sans-serif-condensed` for the condensed width: React Native cannot set a variable font's width axis, and the only packaged Roboto Flex is a single Regular instance, so a bundled copy would fake every bold. Four type sizes; rank by weight.

STORY: The user opens Today, sees where they are on the day's tide and the next low-water window, ticks focus tasks (struck through in place), captures with one tap, and moves to Calendar, Projects and Notes through the nav bar.

FIRST VIEWPORT: Navy top bar with "Today" and the date; a full-width tide curve of the day's events and scheduled tasks with the orange buoy at now, the bank line for remaining capacity, and the next free window labelled; below, Focus (n of 3) and Next as Material lists; nav bar; orange capture FAB bottom right.

FORM: Tide Almanac, candidate 7 of 7 on the ordered list; seed:eeafb85c5673740d. Raises kept: capacity overflow named in minutes (j-card), one plot owns the field (Saville), tight type scale (slide rack), done struck in place (doujin), tinted neutrals (plate section).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
