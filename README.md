# Dead Pixel Test

A clean, fast, 100% offline display diagnostic tool for checking new monitors, laptops, tablets, and used phones in fullscreen — no download, no account, and zero ads.

## Features

- **Dead & stuck pixels**: Fullscreen solid colors (black, white, red, green, blue, cyan, magenta, yellow, 50% gray) with optional alignment crosshairs.
- **Grayscale & banding**: Smooth horizontal/vertical ramps, RGB color ramps, adjustable stepped bars (16 / 32 / 64 levels), plus near-black (1–16) and near-white (240–255) calibration grids.
- **Backlight bleed & uniformity**: Pitch black, 8% dark gray, 25% mid gray, and full white screens for checking IPS glow, mura, vignetting, and tint shift.
- **Burn-in & image retention**: High-contrast checkerboard, 10% uniform dark gray, red/blue OLED wear checks, and an optional low-contrast gentle pixel wash behind a photosensitive safety prompt.
- **Ghosting & response time**: Three-track `requestAnimationFrame` motion test (480 / 960 / 1440 px/s) plus a frame-skipping box grid for camera checks.
- **Refresh rate (Hz) & clarity**: Live measured Hz and frame-time oscilloscope graph, 1px physical subpixel checkerboard, and fine text / chroma subsampling sharpness chart.
- **Inspection checklist & JSON backup**: Mark each test Pass/Issue, pin defect coordinates (`x%, y%`) on screen, export or import JSON backups locally, and clear with Undo.

## Controls

- **Tap / Click** (or `→` / `Space`): Next pattern
- **`←`** or swipe right: Previous pattern
- **`H`**: Hide or show floating controls (tap the bottom pill to restore)
- **`M`**: Pin/mark the last pointer coordinate
- **`F`**: Toggle browser fullscreen (falls back to CSS fullscreen overlay on iOS Safari)
- **`Esc`**: Exit fullscreen test
- **`Ctrl+S` / `⌘S`**: Download fixed offline HTML

## Privacy & page views

All inspection results, pinned spots, and language preferences stay strictly in your browser’s local storage. There are zero uploads, zero external runtime dependencies, and zero ads.

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page views only under the fixed path `/dead-pixel/`. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and offline use

Browser tabs check for updates when opened or reloaded. Installed home-screen apps keep a separate cached copy and update manually via **? → Check for updates and install**. Download the standalone HTML via **? → Download offline HTML** (or `Ctrl+S` / `⌘S`) to keep a fixed offline copy that never auto-updates.

- **iPhone / iPad**: Open in Safari → Share → **Add to Home Screen**.
- **Android**: Open in Chrome → `⋮` menu → **Install** or **Add to Home screen**.

## Languages

English and Traditional Chinese (`zh-TW`) are fully translated in `v001 · Beta`, with concise localized core labels and shell strings for all 18 supported languages. Automatic mode uses the browser’s primary language and falls back to English.

## Development

Use Node.js 22.15+ or 24+ and Git:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Planned public URL (pending GitHub Pages deployment): `https://peterkuo.github.io/dead-pixel/` · [Shared Directory](https://peterkuo.github.io/webApps/)

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
