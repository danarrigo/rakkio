## ✅ Proof

**Verification level:** Level 3 (High risk) - renames the auth cookies and the development identity header, adds a data migration, and changes shared code across the API, web, mobile, deploy and CI.

### Tasks
| Task | Result |
|---|---|
| Rename the product to Tidewell in all user-facing text (web, mobile, API messages, docs) | ✅ Done |
| Keep the lowercase wordmark spelling ("tidewell") in logo labels and page titles | ✅ Done |
| Rename the Rust crate, binaries, log filters, Dockerfiles, compose, CI and doc commands to tidewell-api | ✅ Done |
| Rename the npm packages (tidewell, @tidewell/web, @tidewell/minimatch-compat, tidewell-mobile) and regenerate both lockfiles with only name changes | ✅ Done |
| Rename internal identifiers (cookies, dev header, browser storage keys, metrics, DB/user/bucket names, sync markers, test hostnames, env vars, log/backup file names), with no fallback to the old names | ✅ Done |
| Switch domains to tidewell.example, drop the old prosepect.com entries | ✅ Done (no onrender.com hostnames existed) |
| Point GitHub links at danarrigo/tidewell | ✅ Done |
| Mobile app: name Tidewell, slug/scheme tidewell, package com.tidewell.app, and the sign-in return link | ✅ Done |
| Brand assets: SVG titles/labels updated | ⚠️ Partial: the visible logo artwork still spells the old name (see risks) |
| Branding tests check for Tidewell and for no old names | ✅ Done |
| Store the "keep my version" conflict choice as 'tidewell' (new migration 0036, existing migrations untouched) | ✅ Done |
| Regenerate the OpenAPI file and TypeScript schemas with the generator | ✅ Done |
| Old names only remain in migrations | ✅ Done (6 existing migrations plus the new 0036 that replaces the value) |

### Tests
- Full Rust API suite against PostgreSQL 16 — ✅ 270 passed, 0 failed
- Web unit tests — ✅ 206 passed
- Web browser tests (desktop + Pixel 7, with the real API running) — ✅ 438 passed, 4 skipped, 2 flaky (passed on retry; calendar selected-day and inbox, unrelated to the rename). The first run had 20 failures, all from my new "no old name" check: it also scanned the dev server's page source, which contains the local folder path. I narrowed it to visible text, titles and labels, and the branding file then passed 30/30.
- Production security/indexing browser tests — ✅ 135 passed, 1 skipped
- Mobile tests — ✅ 6 passed. Python Discord tests ✅ 5 passed. Personal self-hosting packaging tests ✅ 8 passed.
- New tests added:
  - The API branding test now checks that the OpenAPI document, session cookie and metrics say Tidewell and never mention either old name. It also checks that CORS accepts only tidewell.example and rejects the old sites.
  - The "keep my version" choice is named "tidewell" in the API and the old value is rejected.
  - The choice saves and reads back as "tidewell" after all migrations. The database rejects the old value, and all four constraints accept only the new one.
  - The migration turns an existing stored old value into "tidewell".
  - Web branding browser test: public pages and the workspace show no old name in visible text, title or labels.
- Totals: about 1,070 passed, 0 failed, 5 skipped, 2 flaky (passed on retry)

### UI changes
| Before | After |
|---|---|
| ![before desktop](home-before-desktop.png) | ![after desktop](home-after-desktop.png) |
| ![before mobile](home-before-mobile.png) | ![after mobile](home-after-mobile.png) |

The public home page is also the sign-in page. The text, page title and logo label now say Tidewell, but the logo graphic still looks the same (see risks).

### Checks
| Check | Command | Result |
|---|---|---|
| Rust format | `cargo fmt --all -- --check` | ✅ |
| Rust lint | `cargo clippy --workspace --all-targets --all-features -- -D warnings` | ✅ |
| Rust tests | `cargo test --workspace --all-targets` (PostgreSQL 16) | ✅ |
| Install | `npm ci` (root and apps/mobile) | ✅ |
| Web format / typecheck / lint / unit / build | `npm run format:check:web`, `typecheck:web`, `lint:web`, `test:web`, `build:web` | ✅ |
| Web e2e | `playwright test` (default + security configs) | ✅ (2 flaky, passed on retry) |
| Mobile format / typecheck / lint / test | `npm run format:check`, `typecheck`, `lint`, `test` | ✅ |
| Python | Discord and personal self-hosting unittest suites | ✅ |
| API contract | `npm run generate:api` (re-run gives no diff) | ✅ |
| Compose | `docker compose config --quiet` | ✅ |
| Name sweep | `git grep -niI -e rakkio -e prosepect` | ✅ only migrations |

### Files changed
- `apps/api/**` — crate renamed to tidewell-api. Renamed cookies, dev header, metrics, sync markers, messages and the conflict-choice enum. Tests updated. The rebrand test was rewritten and a conflict-choice test file was added.
- `migrations/0036_tidewell_conflict_choice.sql` — new: moves stored values to 'tidewell' and recreates the four CHECK constraints.
- `apps/web/**` — UI text, page titles, logo label, storage keys, CSP (old API domain removed), tests. Prettier re-wrapped a few longer lines.
- `apps/mobile/**` — app name/slug/scheme/package, wordmark label, copy, API default URL, dev header.
- `openapi/openapi.json`, both `schema.d.ts` — regenerated.
- `package.json`, `package-lock.json`, `apps/*/package.json`, `apps/mobile/package-lock.json`, `packages/minimatch-compat/package.json`, `Cargo.lock` — names only.
- `compose.yaml`, `deploy/personal/**`, `apps/*/Dockerfile`, `.github/workflows/ci.yml`, `.env.example`, `scripts/**` — DB/user/bucket/project/binary/env names.
- `README.md`, `PRD.md`, `CONTEXT.md`, `SECURITY.md`, `docs/**`, brand README/SVGs — renamed. Removed the README note that said old identifiers were kept.

### Check it yourself
1. Run `git grep -niI -e rakkio -e prosepect`. Only files under `migrations/` should match.
2. Run `npm ci && npm run dev:web` and open the home page. The tab title is "tidewell" and the text says "Tidewell". The logo graphic still shows the old letters (known, see below).
3. With PostgreSQL running, run `cargo test -p tidewell-api --test conflict_choice`. All 3 tests should pass.

### Not verified & risks
- **The visible logo still shows the old name.** The web logo (`BrandLogo.vue`) and the mobile `Wordmark.tsx` are outlined letter shapes from the Inter font, and they still spell the old name. Only their accessible labels changed. The repo has no font file or script to redraw them for "tidewell", so I left them, as you asked for rasters. The favicon and app icons show just a lowercase "r". They contain no wordmark and were not regenerated. The brand README now describes a "tidewell" wordmark, which the artwork doesn't match yet.
- CI was not run: the workflows run only on pushes to main and on pull requests, so nothing ran for this branch. It will run when the PR is opened. Expect `rust-audit` / `npm-audit` to fail as on main (pre-existing advisories, out of scope).
- Not run here: the Docker image builds, the disposable self-hosting smoke test (`scripts/personal/smoke.sh`) and the Caddy container check, because the sandbox has no Docker daemon. The mobile app was not built or launched on a device. Its deep link (`tidewell://auth`) is covered only by typecheck/lint/tests.
- Any existing session, OAuth cookie, browser setting or Google sync marker under the old names stops being recognized. This is intended, since there are no users or data.
- The migration test seeds only `user_settings` with the old value. The other three tables are checked through their new constraint definitions, not with seeded rows.

### Decisions & assumptions
- Wording rule: the product name in sentences and UI labels became "Tidewell". Logo labels, page titles ("Privacy Policy | tidewell") and machine identifiers are lowercase "tidewell".
- The Google Tasks list Tidewell creates is titled "Tidewell". The reserved profile handle is "tidewell".
- New tests that check the old names are absent build those names from pieces, so the final name sweep stays clean outside migrations.
- The old CORS cutover test (two sites allowed) became a single-site test, because the old domain is gone.
- I made no other code changes.

### Links
- Branch: `feat/rename-tidewell`
- Commit: rename commit `e062500`
- CI: not run (no PR yet; workflows trigger only on pull requests and main)
