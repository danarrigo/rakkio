---
name: Tidewell for Android
description: The day read like a tide table - a navy chart-ink shell over sea-mist Material lists.
colors:
  shell: "#0E2A3B"
  on-shell: "#FFFFFF"
  on-shell-muted: "#9DBFC4"
  primary: "#1F5D73"
  on-primary: "#FFFFFF"
  primary-container: "#C6DDE0"
  on-primary-container: "#0E2A3B"
  tide-fill: "#1F5D73"
  tide-line: "#8FC7C9"
  tide-over: "#E4572E"
  buoy: "#E4572E"
  on-buoy: "#FFFFFF"
  warn-container: "#FDE4DC"
  on-warn-container: "#A8361A"
  error: "#B3261E"
  surface: "#F4F7F7"
  surface-container: "#E7EEEE"
  surface-container-high: "#D9E4E6"
  on-surface: "#13303F"
  on-surface-variant: "#4F6873"
  outline: "#CBD9DB"
  outline-strong: "#8FA8AE"
  scrim: "rgba(14, 42, 59, 0.4)"
  shell-dark: "#0F2A3A"
  on-shell-dark: "#EAF4F4"
  on-shell-muted-dark: "#8FB2B8"
  primary-dark: "#8FC7C9"
  on-primary-dark: "#0E2A3B"
  primary-container-dark: "#1F4D5E"
  on-primary-container-dark: "#DDF0F1"
  tide-over-dark: "#F06A43"
  buoy-dark: "#F06A43"
  warn-container-dark: "#4A2117"
  on-warn-container-dark: "#FFB59F"
  error-dark: "#F2B8B5"
  surface-dark: "#0B161B"
  surface-container-dark: "#132228"
  surface-container-high-dark: "#1B2E35"
  on-surface-dark: "#DCE8EA"
  on-surface-variant-dark: "#9AB2B9"
  outline-dark: "#24363D"
  outline-strong-dark: "#4C6670"
  scrim-dark: "rgba(0, 0, 0, 0.5)"
typography:
  title:
    fontFamily: "Roboto, sans-serif"
    fontSize: "22sp"
    fontWeight: 600
    lineHeight: "28sp"
  body:
    fontFamily: "Roboto, sans-serif"
    fontSize: "16sp"
    fontWeight: 400
    lineHeight: "22sp"
  body-strong:
    fontFamily: "Roboto, sans-serif"
    fontSize: "16sp"
    fontWeight: 500
    lineHeight: "22sp"
  support:
    fontFamily: "Roboto, sans-serif"
    fontSize: "14sp"
    fontWeight: 400
    lineHeight: "20sp"
  support-strong:
    fontFamily: "Roboto, sans-serif"
    fontSize: "14sp"
    fontWeight: 500
    lineHeight: "20sp"
  time:
    fontFamily: "sans-serif-condensed, Roboto, sans-serif"
    fontSize: "14sp"
    fontWeight: 700
    lineHeight: "20sp"
    fontFeature: "tnum"
  label:
    fontFamily: "sans-serif-condensed, Roboto, sans-serif"
    fontSize: "12sp"
    fontWeight: 700
    lineHeight: "16sp"
    letterSpacing: "0.8px"
rounded:
  box: "6dp"
  chip: "8dp"
  field: "12dp"
  container: "16dp"
  full: "9999dp"
spacing:
  xs: "4dp"
  sm: "8dp"
  md: "12dp"
  lg: "16dp"
  xl: "20dp"
  xxl: "28dp"
  gutter: "20dp"
components:
  tab-header:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.on-shell}"
    typography: "{typography.title}"
    padding: "0 20dp 12dp"
    height: "56dp"
  fab-buoy:
    backgroundColor: "{colors.buoy}"
    textColor: "{colors.on-buoy}"
    rounded: "{rounded.container}"
    size: "56dp"
  button-filled:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.support-strong}"
    rounded: "{rounded.full}"
    padding: "0 20dp"
    height: "48dp"
  button-filled-disabled:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface-variant}"
    rounded: "{rounded.full}"
  button-text:
    textColor: "{colors.primary}"
    typography: "{typography.support-strong}"
    height: "48dp"
  chip-filter:
    textColor: "{colors.on-surface}"
    typography: "{typography.support-strong}"
    rounded: "{rounded.chip}"
    padding: "0 12dp"
    height: "40dp"
  chip-filter-selected:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    rounded: "{rounded.chip}"
  trailing-chip:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "3dp 8dp"
  trailing-chip-warn:
    backgroundColor: "{colors.warn-container}"
    textColor: "{colors.on-warn-container}"
    typography: "{typography.label}"
    rounded: "{rounded.chip}"
    padding: "3dp 8dp"
  list-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    padding: "8dp 16dp 8dp 0"
    height: "60dp"
  task-checkbox:
    textColor: "{colors.on-primary}"
    rounded: "{rounded.box}"
    size: "22dp"
  search-field:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.full}"
    padding: "0 20dp"
    height: "48dp"
  week-day-selected:
    backgroundColor: "{colors.on-shell}"
    textColor: "{colors.shell}"
    rounded: "{rounded.container}"
    height: "56dp"
  nav-bar:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface-variant}"
  nav-bar-indicator:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
---

# Design System: Tidewell for Android

## Overview

**Creative North Star: "The Tide Almanac"**

The day is read like a tide table. One computed curve of booked load rises with every event and scheduled task, overtops a dashed FULL bank where things overlap, and drains to low water where there is room to work. Everything else in the app is a quiet almanac page under that chart: sea-mist Material lists, hairline rules, condensed figures for times, and a single buoy-orange mark for where you are now.

The system is two materials. A chart-ink navy shell tops every tab and carries the title, the date and (on Today) the tide plot. Below it, a sea-mist surface holds plain Material 3 lists at phone density. Depth comes from that navy-over-mist step, not from cards or shadows. The world refuses the white checkbox list with a purple accent that every to-do app ships: neutrals are tinted from the sea, the accent is a deep sea teal, and the only warm color is the buoy.

The build is code-led: no illustration, no imagery, no generated rasters beyond the brand icon. The tide chart is SVG drawn from real data, never a decorative wave.

**Key Characteristics:**
- Navy shell over sea-mist surface; tonal layering instead of elevation.
- One navy tide plot owns Today's first viewport.
- Buoy orange means now, overflow, or capture; nothing else.
- Four type sizes; rank by weight and condensed figures, not size jumps.
- Done tasks are struck through in place, not hidden or moved.
- 24-hour time everywhere, tabular figures for every number that lines up.
- Material 3 structure kept whole: nav bar, FAB, system Back, edge-to-edge, 48dp targets.

## Colors

A cold sea palette - navy, deep teal, shallow aqua and tinted mist - with a single warm buoy orange. Light and dark schemes are both first-class; `useColors()` in `src/theme/index.ts` picks one from the system scheme, and every key in the frontmatter has a `-dark` sibling that is its dark-scheme value (tide fill, tide line and on-buoy are shared).

### Primary
- **Deep Sea Teal** (primary): checkbox strokes and fills, filled buttons (Save, Complete), text buttons (Change, Choose, Try again), leading list icons, event start times, the pull-to-refresh spinner. In dark it lifts to the shallow aqua so it holds contrast on the dark mist.
- **Sea Glass** (primary-container): the selected nav-bar indicator pill, selected filter chips, checkbox ripple, text selection.

### Secondary
- **Chart-Ink Navy** (shell): the top shell of every tab, the sign-in screen, the splash and adaptive-icon background (set in `app.json`), the full-bleed launcher icon. Text on it is on-shell; secondary text is on-shell-muted.
- **Shallow Water** (tide-line): the tide curve's stroke, the FULL bank line at reduced opacity, and the date subtitle under each shell title.
- **Tide Fill** (tide-fill): the water under the curve, a vertical fade from full to 55% opacity.

### Tertiary
- **Buoy Orange** (buoy): the now line and buoy dot on the tide chart, the word "Now" on a live agenda row, today's date number in the Calendar week strip, the capture text cursor, and the FAB.
- **Overtop** (tide-over): the same hue as the buoy, kept as its own token for overflow - the overlap bar and "+30 m" minutes above the tide, and the OVERLAP readout label. Past overlaps stay drawn at reduced opacity.
- **Warn** (warn-container / on-warn-container): the trailing chip on tasks already past due, including those past due earlier today. **Error** (error) is Material's own and reserved for destructive and failure states.

### Neutral
- **Sea Mist** (surface): every screen background below the shell, stack headers, the system background behind the app.
- **Mist Container** (surface-container / surface-container-high): the nav bar, search field, neutral trailing chips, disabled buttons, and list-row ripples.
- **Deep Water Ink** (on-surface): primary text. Never pure black.
- **Slate Sea** (on-surface-variant): metadata, section labels, done-task titles, trailing chevrons and open-in-new icons.
- **Rule Line** (outline): hairline row dividers. **Strong Rule** (outline-strong): unselected chip strokes.
- **Scrim** (scrim): modal dimming, tinted from the navy in light.

### Named Rules
**The Buoy Rule.** Orange is a position marker, not a brand color. It marks now, water over the bank, and the one capture action per tab. It never fills a second button, a badge, a header, or an icon for decoration.

**The Sea-Tinted Neutral Rule.** Every neutral leans toward the sea. No pure grey and no pure black anywhere; white appears only as text and icons on navy, teal or orange.

## Typography

**Body Font:** Roboto, the Android system variable face (weights 400, 500, 600).
**Label/Time Font:** `sans-serif-condensed`, the system condensed Roboto (weight 700).

**Character:** One family in two widths. The regular width carries reading text; the condensed width carries what is scanned - section labels, times, axis hours, chart annotations - so figures line up tight and quiet beside the prose.

**Platform translation (deliberate).** The direction names Roboto Flex with a condensed width. On Android the build uses the system Roboto variable face and `sans-serif-condensed` instead: React Native cannot drive a variable font's width axis, and the packaged Roboto Flex ships only a Regular instance, so bundling it would fake every bold. This is the recorded form of the world on this platform, not drift.

### Hierarchy
- **Title** (600, 22sp, 28sp line): screen titles in the shell and the capture sheet. The largest size in the app; there is no display tier.
- **Body / Body Strong** (400 / 500, 16sp, 22sp line): list-row titles, task titles, readout values on the tide chart, empty-state titles, selected week-day numbers.
- **Support / Support Strong** (400 / 500, 14sp, 20sp line): metadata lines under rows, shell subtitles (the date), button labels, loading and empty-state copy.
- **Time** (700 condensed, 14sp, 20sp line, tabular figures): start times in the agenda's leading column.
- **Label** (700 condensed, 12sp, 16sp line, 0.8 letter-spacing, uppercase): section headers in lists (FOCUS, NEXT, OVERDUE), the chart readout captions (NEXT FREE, OVERLAP), axis hours, trailing chips. Inside a label, a following detail drops to 400 weight after a middle dot ("FOCUS · 1 OF 2 DONE").

### Named Rules
**The Four Sizes Rule.** Only 22, 16, 14 and 12sp exist. Rank is carried by weight, condensed width and color, never by a new size. Chart annotations drawn in SVG (10-11sp) are part of the plot, not the type scale.

**The Tabular Water Rule.** Every number that sits in a column or updates in place - times, durations, dates in the week strip, chart readouts - uses tabular figures, in 24-hour time with no AM/PM.

## Layout

Phone-first, single column, edge to edge. Each tab draws its navy shell under the status bar (top inset plus 8dp), so the status bar reads light over navy; pushed screens use a plain mist stack header with the status bar following the scheme. The root stack sets this per screen.

- **Gutter:** 20dp on both sides of every list, shell and field.
- **Rhythm:** the 4-8-12-16-20-28dp scale. Sections are separated by 20dp above a 32dp-tall label row; empty states start 28dp down.
- **Rows:** minimum 60dp tall with 8dp vertical padding and a hairline divider. Every row has a 48dp leading column (checkbox, icon or start time) so all titles start on one vertical line.
- **Targets:** 48dp minimum for every touch target, including icon buttons in the shell (pulled 12dp into the gutter so the glyph aligns with the text edge).
- **FAB clearance:** scroll content ends with 96dp bottom padding so the last row clears the FAB.
- **Today's first viewport:** title row, two-column readout (next free left, booked or overlap right), the 124dp tide plot, and an hour axis every three hours ending at 24; the Focus list starts directly below the shell.
- **Not built:** tablet and foldable layouts (a navigation rail at expanded width). The phone layout simply stretches today.

## Elevation & Depth

Flat by default. Depth is the step from navy shell to mist surface to mist containers, plus hairline rules between rows. There are no cards and no shadowed sheets. The only raised object is the buoy FAB at Material level 3 (elevation 3, a navy-tinted shadow), so the one capture action floats above the water.

### Named Rules
**The Waterline Rule.** Surfaces never stack as cards. If something needs separation, use the shell-to-mist step, a container tone, or a hairline - not a shadow.

## Shapes

Material 3 shape roles, kept small and consistent: 6dp for the task checkbox, 8dp for chips, 12dp for multi-line fields (task description), 16dp for the FAB and the Calendar week-day cells, fully round for filled buttons, the search field and radio dots. The tide itself is the one organic shape: quadratic curves through 5-minute step midpoints, smoothed so the water eases rather than steps. Lines are hairline dividers, a dashed bank, and a 1.5dp now line.

## Components

### Tide Chart (signature)
The day as water. `src/today/tide.ts` computes a level per 5-minute step from the earliest booking (or 06:00) to 24:00: each timed event or scheduled task adds 1. Level 1 is the bank (fully booked), labelled FULL on a dashed shallow-water line; above 1 is overlap. The next free window is the first stretch of 30 minutes or more from now. `src/today/TideChart.tsx` draws it on the navy shell:
- **Readout:** NEXT FREE in plain words ("Now - 15:30", "14:00, rest of the day", or "Not today"); on the right, BOOKED total, or OVERLAP in tide-over with its minutes and span when an overlap lies ahead.
- **Water:** smoothed levels as an eased curve (2dp tide-line stroke) over a tide-fill gradient.
- **Overtop:** a 3dp round-capped tide-over bar above each overlap with "+N m"; past overlaps dimmed.
- **Buoy:** a 1.5dp buoy line at now and a 6dp buoy dot riding the water, ringed in shell navy.
- **Axis:** condensed label hours every three hours, ending at 24.
- **Accessibility:** the whole chart is one image with a spoken summary (booked, next free, upcoming overlap).

### Navigation
- **Tab shell (TabHeader):** navy, title plus a shallow-water subtitle, one optional white icon action on the right with a borderless white ripple. Calendar adds its week strip inside the shell: the selected day is an on-shell cell with navy text, today's number is buoy.
- **Nav bar:** Material native tabs on mist container, always labelled: Today (water icon), Calendar, Projects, Notes, More. The selected item sits in a sea-glass indicator pill.
- **Stack headers:** mist surface, no shadow, on-surface tint; system Back throughout.

### Buttons
- **FAB (CaptureButton):** 56dp buoy square with 16dp corners and a white plus, 16dp from the bottom-right. Exactly one per tab: capture a task everywhere, a new note on Notes.
- **Filled:** primary teal, fully round, 48dp (40dp in the capture bar), support-strong label, optional leading icon. Disabled drops to surface-container-high with slate text. A done task's Complete button turns to a mist Undo.
- **Text:** primary-colored support-strong label on a 48dp target (Change, Choose, Try again).

### Lists
- **ListRow:** optional 48dp leading teal icon, body title with up to two lines, support metadata, trailing chevron for in-app destinations or a 20dp open-in-new icon for anything that leaves the app (Groups, Files, Settings on tidewell.example).
- **TaskRow:** a 22dp teal checkbox with 6dp corners on a 48dp target, filled teal with a white check when done; the title strikes through in place and dims to slate. Tapping the text opens the task. A trailing label chip (Today, a time, Now, a date) hides once the task is done; it takes the warn tone when the task is past due.
- **Agenda event row:** the start time in condensed tabular primary in the leading column (buoy "Now" while live), title, then "until HH:MM · location".
- **Section label:** uppercase condensed label in slate, 20dp gutter, with an optional text button on the right.

### Chips
- **Filter chips** (quick dates on a task, parsed hints on capture): 8dp corners, strong-rule outline, support-strong label; selected fills sea glass with a leading check and no outline.
- **Trailing chips:** label type on mist container, or the warn pair for late tasks.

### Inputs
- **Search field:** fully round, mist container fill, no stroke, body type, 48dp.
- **Capture field:** borderless multiline at title size, buoy cursor, sea-glass selection, with a "Saves as" preview of the parsed title.
- **Task description:** 1dp outline, 12dp corners.
- **Date and time:** the Material date picker then time picker (24-hour) from the system, not a custom sheet.
- **Deletes:** destructive actions such as note delete use the trash icon.

### States
Loading, failure and empty states are plain text blocks on the mist surface (20dp gutter, 28dp top): a teal activity indicator with support copy, a describe-the-error line with a Try again text button, or a body-strong title with support detail. No illustrations.

### Motion
No motion is authored yet beyond platform defaults (stack screens fade from bottom, Material ripples). The candidates the world suggests are the water filling the tide on load and the buoy settling at now; neither is built.

## Do's and Don'ts

### Do:
- **Do** open every tab with the navy shell and keep Today's first viewport for the tide plot alone.
- **Do** keep buoy orange to now, overflow above the bank, the capture cursor and the one FAB per tab.
- **Do** set times and durations in condensed tabular figures, 24-hour, with plain-language spans ("Now - 20:00").
- **Do** strike completed tasks through in place and dim them to on-surface-variant.
- **Do** show open-in-new on any row that leaves the app, and a chevron only for in-app destinations.
- **Do** use the token pairs from `src/theme/index.ts` through `useColors()` so light and dark both hold.
- **Do** keep 48dp targets and a shared 48dp leading column so row titles align.

### Don't:
- **Don't** ship the white checkbox list with a purple accent; the accent is sea teal on tinted mist.
- **Don't** add a fifth type size or bundle Roboto Flex to fake its width axis.
- **Don't** wrap list content in cards or add shadows; only the FAB is raised.
- **Don't** put a second chart, illustration or decorative wave in the shell; the tide is drawn from data or not at all.
- **Don't** use pure grey or black for any surface or text.
- **Don't** add a second FAB or an orange secondary button on the same screen.
