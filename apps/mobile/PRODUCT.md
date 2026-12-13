# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Stack

React Native via Expo (managed workflow), TypeScript, Expo Router, EAS Build producing the Google Play `.aab`. Lives in `apps/mobile` of the Tidewell monorepo and talks to the existing Tidewell REST API (`openapi/openapi.json`); it does not embed the web app.

## Users

Any individual who wants one place to plan their day across tasks, projects, notes and calendars. The creator is the first daily user; public beta users at tidewell.example follow. On a phone they are usually mid-day: capturing something quickly, checking what is next, completing or rescheduling work between other activities.

## Product Purpose

Tidewell is a personal productivity workspace that combines a daily command center, tasks, outcome-oriented projects, notes, calendars, files and priorities. The Android app gives the same product, with feature parity with the web app, redesigned for the phone rather than ported from the desktop layout. Success: the user can run their whole day from the app without reaching for the website.

## Positioning

One actionable view: events, scheduled work, deadlines and up to three daily focus tasks in one place, with conflict-aware two-way Google Calendar and Google Tasks synchronization that never silently destroys changes. Open source (AGPL) and self-hostable, with portable exports.

## Operating Context

- Sign-in is Google only. Google Calendar and Google Tasks connections are optional and requested separately.
- Daily ritual: the Today view, choosing up to three focus tasks, and an automatic or manual daily review with carry-forward decisions.
- Capture: quick task capture with deterministic natural-language date parsing; tasks can be standalone or belong to a project, with subtasks, labels, priorities, reminders, recurrence and manual ordering.
- Calendar: native and selected Google calendars in day, week, month and agenda views; tasks can be scheduled as time blocks; drag rescheduling with undo.
- Groups: shared planning spaces (such as a college class) with owners, leaders and members, shared assignments with private per-member progress, and @handles.
- Optional integrations: Discord commands; Edunex (ITB LMS) assignment import, owner-only.

## Capabilities and Constraints

- Feature parity target with the web app: Today, Inbox, tasks, Calendar, Projects, Notes (safe Markdown, links to projects/tasks/events, attachments), Files, global search, Groups, Settings (preferences, handle, integrations, Todoist import, exports, legal, account deletion).
- Online-first; the API is the source of truth. Optimistic concurrency via task/event versions; conflicts must be surfaced, not overwritten.
- Mobile sign-in needs a new server path (native Google Sign-In exchanged for a session); the web uses cookie sessions with CSRF.
- Edunex only accepts connections from end-user networks, so the device fetches it directly.
- Undecided: push notifications (planned for a later phase); offline editing (not planned).

## Brand Commitments

- Name: Tidewell.
- Voice: calm and focused, a quiet command center rather than a hype-driven productivity app. Copy is plain, specific and honest about what syncs and what does not.

## Evidence on Hand

- Product requirements: `PRD.md`; domain language: `CONTEXT.md`; legal pages at tidewell.example/privacy and tidewell.example/terms.
- No testimonials, user counts, ratings or press exist. Do not fabricate them in store listings or onboarding.

## Product Principles

1. One actionable view: what to do now is never more than one tap away.
2. Never lose the user's work: synchronization and edits surface conflicts instead of silently overwriting.
3. User ownership: data is exportable and the product stays self-hostable.
4. Focused defaults: useful without configuration; integrations are optional.
5. Calm over busy: fewer, clearer surfaces instead of dashboards of everything.
