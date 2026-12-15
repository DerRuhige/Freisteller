# Freisteller – In-Browser Background Remover

**English** · [Deutsch](README.md)

![Freisteller – background removal without uploads](assets/readme-banner-en.png)

**Version 1.5.0**

Freisteller cuts the background out of images – using the ISNet model, running entirely in your browser. No uploads, no account, no tracking: your images never leave your device.

---

## Features

- **AI in the browser**: ISNet model via WebAssembly/ONNX, with optional WebGPU acceleration
- **Three model sizes**: small (44 MB), medium (88 MB), large (176 MB)
- **Brush corrections**: restore wrongly removed areas or erase leftovers, with soft edges
- **Undo and redo** (Ctrl+Z / Ctrl+Shift+Z)
- **Zoom 100–500 %** while correcting – the mouse wheel zooms at the cursor position
- **Before/after comparison**: a slider overlays the original on the cutout
- **Batch processing**: process several images at once, download individually or all together
- **Background replacement**: put a color, **bokeh** (blurred original) or your **own image** behind the subject
- **Edge feather**: soften hard cut edges into smooth transitions
- **Live adjustments** without a new model run: background, edge feather, target size, PNG/WebP/JPEG, quality
- **Installable (PWA)**: add it to your home screen or desktop, with a **share target** („Share → Freisteller“ on Android)
- **Copy the result** to the clipboard or save it as a file
- **Keyboard shortcuts** with a built-in overview (`?`)
- **Works offline** via a service worker: after the first run, no connection needed
- **Drag & drop anywhere on the page**, file picker, or paste with Ctrl+V
- Transparency is shown as a **checkerboard pattern** within the image bounds – just like in the exported file
- No cloud, no cookies, no telemetry – everything stays local

---

## Changelog

**1.5.0**
- **Background replacement**: place a color, bokeh (blurred original) or your own image behind the subject – still without a new model run
- **Edge feather**: a slider for soft transitions along the cut edge
- **PWA**: installable as an app (manifest, icons); on Android, shared images land directly in Freisteller (Web Share Target)
- Batch processing now also uses bokeh and background settings
- Release image and app icon in the cutting-board style

**1.4.0**
- **Zoom** (100–500 %) while correcting; the mouse wheel zooms at the cursor position
- **Before/after comparison** via slider
- **Batch processing** for multiple images with single and bulk download
- **Redo** (Ctrl+Shift+Z) with its own history
- **Keyboard shortcuts**: 1/2/3 for brush modes, `[`/`]` for brush size, `?` shows the overview
- **Copy button** for the clipboard
- **Offline support** via service worker – model and app stay cached permanently
- Fix: the model fetch is no longer touched by the service worker on first run (fixed `Load failed`)
- Mobile polish: larger default brush, larger tap targets

**1.3.0**
- Robust error handling: errors stop the progress display and scroll to the message
- Model and device selects are locked during a run
- Brush ring cursor shows the brush size at the cursor
- Ctrl+Z, Ctrl+V paste, and drop anywhere on the page
- Undo stores only the affected mask (less RAM)

**1.2.0**
- Redesign **„Der Schnittbogen"** (the cutting board): cutting mat, crop marks, cut-line animation and a falling original layer
- Transparency shown as a checkerboard within the image bounds
- Live preview while painting (per frame, without encoding)

**1.1.0**
- Mask editor: **erase** and **restore** with brush size and soft edges
- Undo for brush strokes
- Processing settings: model size, GPU/CPU, background color, target size, file format, quality
- Live result adjustments without a new model run

**1.0.0**
- Initial release

---

## Getting started

Requires Node.js 18+.

```bash
npm install
npm run build
npx serve dist
```

Then open http://localhost:3000 in your browser.

> On first use, the browser downloads the selected model once (44–176 MB). A
> service worker stores it permanently – afterwards the app works offline
> without downloading anything again.

Tests (Playwright, require a Chromium build):

```bash
npm run test:e2e        # basic flow: cutout, brush, undo
npm run test:features   # shortcuts, zoom, comparison, copy, batch
node e2e-offline.mjs    # offline run after reload
```

---

## Usage

1. **Load an image** – drag & drop, file picker, or Ctrl+V; multiple images at once are supported
2. **Cut out** – choose model and device; the progress line shows model loading and cutting
3. **Adjust, save** – correct with brush and zoom, put a color, bokeh or your own image behind the subject, pick edge feather and format, then copy or save

### Keyboard shortcuts

| Action | Keys |
|---|---|
| Mode off / erase / restore | `1` `2` `3` |
| Smaller / larger brush | `[` `]` |
| Undo / redo | `Ctrl+Z` / `Ctrl+Shift+Z` |
| Paste image | `Ctrl+V` |
| Leave painting mode | `Esc` |
| Shortcut overview | `?` |

---

## Install as an app

The website detects your device and shows matching instructions in the “Install as an app”
section – on supported browsers it also offers a direct install button. The page needs to be
opened over HTTPS (e. g. the Netlify address).

| Device | How |
|---|---|
| Windows / Linux – Chrome, Edge | Install icon in the address bar, or menu → “Install Freisteller” |
| Mac – Chrome, Edge | Menu → “Install Freisteller” |
| Android – Chrome | Menu (⋮) → “Install app” – afterwards Freisteller appears in the system share sheet |
| iPhone / iPad – Safari | Share button (square with arrow) → “Add to Home Screen” |
| Firefox | No installation available; Freisteller runs in a tab, including offline support |

The installed app starts in its own window without an address bar and works fully offline
after the first model run.

---

## Project structure

```
freisteller/
├── public/
│   ├── index.html          Interface (German)
│   ├── manifest.webmanifest  PWA manifest + share target
│   ├── icons/              App icons (192/512)
│   └── sw.js               Service worker (offline cache)
├── src/
│   ├── main.js             Logic: model, masks, rendering, export
│   └── style.css           Design „Der Schnittbogen"
├── tools/
│   ├── banner.html         README banner (template, DE/EN)
│   ├── release-banner.html Release image (template)
│   └── icon.html           App icon (template)
├── assets/
│   ├── readme-banner.png   Banner German
│   ├── readme-banner-en.png  Banner English
│   └── release-banner.png  Release image
├── e2e.mjs                 Basic flow test
├── e2e-features.mjs        Feature tests
├── e2e-offline.mjs         Offline test (service worker)
├── build.mjs               esbuild bundle into dist/
└── netlify.toml            Deployment configuration
```

---

## Technical details

| Component | Implementation |
|---|---|
| Model architecture | ISNet (U²-Net family) for salient object segmentation |
| Model sizes | `isnet_quint8` (44 MB) · `isnet_fp16` (88 MB) · `isnet` (176 MB) |
| Runtime | ONNX Runtime Web – WebAssembly, optional WebGPU |
| Masks | Full-resolution canvases, soft radial brush edge |
| Export | PNG (transparency), WebP and JPEG with quality and target-size options |

On first use, the browser downloads the model from `staticimgly.com` and stores it permanently in the cache.

---

## Privacy

- No uploads: images are processed exclusively in the browser
- No tracking, no cookies, no analytics, no accounts
- The only external request: the one-time model download on first use
- Source code fully open and inspectable

---

## Browser compatibility

| Browser | Supported |
|---|---|
| Google Chrome (current) | ✅ |
| Microsoft Edge (current) | ✅ |
| Brave / Opera / Vivaldi | ✅ |
| Firefox (current) | ✅ |
| Safari (current, macOS/iOS) | ✅ |

WebGPU is optional – without it, everything runs on the CPU.

---

## License

MIT License – free to use, modify and distribute, see [LICENSE](./LICENSE).
