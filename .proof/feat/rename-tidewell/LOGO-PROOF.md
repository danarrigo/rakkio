## ✅ Proof

**Verification level:** 2 Standard - this changes visible brand artwork (logo, favicon, app icons) and the tests that pin it; nothing else in the app changed.

### Tasks

| Task | Result |
|---|---|
| Web logo visibly reads "tidewell" (Inter SemiBold outlines, same height 40, same baseline and letter size, colour from the surrounding text) | ✅ Done |
| Mobile wordmark uses the same outlines and updated crop numbers | ✅ Done |
| Favicon and all app icons show a lowercase "t" instead of "r", made from the same font | ✅ Done |
| Every PNG/ICO regenerated from its SVG at the same pixel sizes (ICO keeps 16/32/48/96) | ✅ Done |
| Tests that pin the logo/icon updated; icon size checks still pass | ✅ Done |
| Old name only appears under `migrations/` | ✅ Done (`git grep -niI -e rakkio -e prosepect` matches only `migrations/`) |

### Tests

- Web logo shape (fingerprint of the new 8-letter outline, letter count, repeated letters "e"/"l" identical) — ✅ updated
- Favicon and standalone icon shape (new fingerprint, and a new check that the icon glyph is exactly the logo's "t") — ✅ updated
- Browser test of the logo on every public and workspace page, light and dark, desktop and phone — ✅ updated (logo width 97 → 120)
- Favicon PNG/ICO sizes and bytes (96 px PNG, ICO with 16/32/48/96 frames, 96 frame identical to the PNG) — ✅ unchanged and passing
- Totals: web unit tests 206/206 passed (31 files); branding browser tests 30/30 passed (desktop + mobile); mobile tests 6/6 passed

### UI changes

| Before | After |
|---|---|
| ![before desktop](./before-home-desktop.png) | ![after desktop](./after-home-desktop.png) |
| ![before mobile](./before-home-mobile.png) | ![after mobile](./after-home-mobile.png) |

Favicon and app icons, before (top) and after (bottom):

![icons before and after](./icons-before-after.png)

### Checks

| Check | Command | Result |
|---|---|---|
| Install | `npm ci` (root) | ✅ |
| Formatting (web) | `npm run format:check:web` | ✅ |
| Types (web) | `npm run typecheck:web` | ✅ |
| Lint (web) | `npm run lint:web` | ✅ |
| Unit tests (web) | `npm run test:web` | ✅ 206 passed |
| Build (web) | `npm run build:web` | ✅ |
| Branding browser test | `npx playwright test e2e/branding.spec.ts` (apps/web, desktop + mobile projects) | ✅ 30 passed — see note below |
| Install (mobile) | `npm ci` (apps/mobile) | ✅ |
| Formatting (mobile) | `npm run format:check` | ✅ |
| Types (mobile) | `npm run typecheck` | ✅ |
| Lint (mobile) | `npm run lint` | ✅ |
| Tests (mobile) | `npm run test` | ✅ 6 passed |

### Files changed

- `apps/web/src/components/BrandLogo.vue` — new outlines spelling "tidewell"; drawing area widened from 97 to 120 to fit the longer word.
- `apps/mobile/src/components/Wordmark.tsx` — same outlines; crop numbers now 9.91 / 100.2.
- `apps/web/public/favicon.svg`, `apps/web/public/brand/icon.svg`, `apps/mobile/assets/brand/{icon,adaptive-foreground,monochrome,splash}.svg` — "r" replaced by "t".
- `apps/web/public/favicon.png`, `apps/web/public/favicon.ico`, `apps/mobile/assets/images/{icon,android-icon-foreground,android-icon-monochrome,splash-icon}.png` — re-rendered from the SVGs at the same sizes (96; 16/32/48/96; 1024; 1024; 1024; 288).
- `apps/web/src/components/BrandLogo.test.ts`, `apps/web/e2e/branding.spec.ts` — new pinned values and extra checks.
- `apps/web/public/brand/README.md`, `apps/mobile/assets/brand/README.md` — "r" → "t" in the descriptions.

### Check it yourself

1. Check out branch `feat/rename-tidewell` and run `npm ci && npm run dev:web`.
2. Open the home page: the top-left logo reads "tidewell"; the browser tab icon is a "t".
3. Open `apps/mobile/assets/images/icon.png`: a white "t" on navy.

### Not verified & risks

- The mobile app itself was not launched; the mobile wordmark and icons were checked by tests, type checks and by looking at the rendered PNGs, not on a device.
- The installed browser in the sandbox did not match the project's Playwright version, so the browser test ran with a temporary, uncommitted setting pointing Playwright at the pre-installed Chromium. The test file itself was not changed for this.
- Google and browsers may keep showing the old cached favicon for a while after deploy.

### Decisions & assumptions

- **Logo display size kept the same (no layout change).** The logo box is still 7rem wide on web and 102 px on mobile sign-in, so the longer word "tidewell" renders about 20% smaller than "rakkio" did. If you want the letters the same size as before, the web width would go to about 8.7rem and the mobile width to about 132 — not done because the task said no layout changes.
- The font instance was matched to the existing artwork: Inter 4.1 variable, weight 600, optical size 24. It reproduces the old letters' positions exactly and the outlines to within 0.001 font units.
- The word is centred with about 9.9 units of empty space on each side (before: about 9.7).
- The "t" in the icons uses the same rule as the old "r": the letter's height is fitted to 64 of the 96 units and centred. Because "t" is taller than "r" relative to its width, this keeps the same overall size box.
- PNGs were rendered with cairosvg + Pillow in the sandbox (ImageMagick there could not read SVG). Colour types are unchanged except `icon.png`, which is now 8-bit RGBA instead of 16-bit RGBA (same pixel size).
- The images here are linked with relative paths because a commit cannot contain its own SHA; the same images are linked by SHA in the final report.

### Links

- Branch: `feat/rename-tidewell`
- Artwork commit: `67875bf`
- CI: not run (CI only runs on PRs and main)
