# App icon and splash sources

Every raster in `assets/images/` except the Google sign-in buttons is rendered from an SVG here. Each SVG wraps the lowercase `r` from the web favicon (`apps/web/public/favicon.svg`, Inter SemiBold, SIL OFL 1.1, see `apps/web/public/brand/`) at a fixed scale on the 96-unit canvas.

| Source | Output | Size | Notes |
| --- | --- | --- | --- |
| `icon.svg` | `icon.png` | 1024 | Full-bleed navy `#0E2A3B`, glyph at 0.72 |
| `adaptive-foreground.svg` | `android-icon-foreground.png` | 1024 | Transparent, glyph at 0.6 to sit inside the adaptive-icon safe zone |
| `monochrome.svg` | `android-icon-monochrome.png` | 1024 | Same as the foreground; Android tints it for themed icons |
| `splash.svg` | `splash-icon.png` | 288 | Transparent, full glyph; the splash background color is set in `app.json` |

The adaptive icon background is the solid color in `app.json`, so no background image ships.

Render with ImageMagick from `apps/mobile`:

```sh
r() { convert -background none -density 1200 "assets/brand/$1.svg" -resize "$2x$2" "assets/images/$3"; }
r icon 1024 icon.png
r adaptive-foreground 1024 android-icon-foreground.png
r monochrome 1024 android-icon-monochrome.png
r splash 288 splash-icon.png
```

`sign-in-with-google-{dark,light}.png` are copies of the official Google button artwork already shipped by the web app in `apps/web/public/`; do not edit them.
