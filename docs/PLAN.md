# Atelier: Offline Open-Source Canva Alternative

> **This is the original plan, kept for history.** Some choices changed along the way. See the [README](../README.md) and [CONTRIBUTING](../CONTRIBUTING.md) for how Atelier works today.

**Goal:** a design tool as easy to use as Canva that runs **100% offline** once loaded. No accounts, no telemetry, no network calls at runtime. It ships as an **installable web app (PWA)**: open it once from any static host (or `localhost`), install it, and from then on it works with no connection. Everything it needs (fonts, templates, icons, AI models) is cached on the device.

**License:** **AGPL-3.0**. Since Atelier is a web app, AGPL means anyone who hosts a modified version for others has to publish their changes, which keeps forks open. Bundled assets keep their own licenses (OFL/CC0/MIT).

## 1. Product Scope

### MVP (v0.1)

- Pick a document size from presets (IG post/story, YouTube thumb, flyer, A4/Letter, business card, slide 16:9) or enter a custom size.
- Canvas with pages (multi-page docs).
- Elements: text, image, shapes, lines/arrows, icons, SVG illustrations, frames (image masks), groups.
- Inline rich text editing, font picker (bundled fonts), text effects (shadow, outline; curved text later).
- Transform: move/resize/rotate, snapping + smart guides, align/distribute, layers panel, lock/hide.
- Image tools: crop, flip, filters (brightness/contrast/saturation/blur), opacity, corner radius.
- Undo/redo, copy/paste (including pasting images from the system clipboard), keyboard shortcuts.
- Templates browser (bundled JSON templates).
- Export: PNG, JPG, SVG, PDF (vector, print-ready with bleed option).
- Designs stored on the device, a "Recent designs" home screen, and import/export of `.atelier` files.

### v0.2 to v0.5

- Brand kit (colors, fonts, logos) stored locally.
- Offline **background removal** (ONNX model in the browser).
- Charts and tables, QR code generator.
- Animated export (GIF/MP4) via ffmpeg.wasm.
- Presentation mode.
- Plugin API (JS, sandboxed in an iframe/worker).
- Import: SVG, PDF page as image, PSD (basic, via ag-psd).

### v1.0+ (optional local AI packs, WebGPU)

- Text-to-image (Stable Diffusion via ONNX/WebGPU, user-installed model).
- Copy helper via WebLLM.
- Upscaling (Real-ESRGAN ONNX).
- Object eraser / inpainting (LaMa ONNX).

### Explicit non-goals

- Cloud collaboration, accounts, marketplace. (Peer-to-peer collaboration on a local network using CRDTs is a possible later stretch.)

## 2. Tech Stack

| Layer             | Choice                                                                                                                              | Why                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| App shell         | **PWA**: Vite + `vite-plugin-pwa` (Workbox)                                                                                         | Service worker precaches the whole app and its assets. Installable on desktop and mobile Chrome/Edge/Safari. |
| UI                | **React + TypeScript**                                                                                                              | Ecosystem, speed.                                                                                            |
| Styling           | Tailwind + Radix UI primitives                                                                                                      | Accessible, fast to build Canva-like panels.                                                                 |
| Canvas engine     | **Fabric.js v6** (MIT)                                                                                                              | Built-in object model, inline text editing, SVG import/export, filters, clipPath masks.                      |
| State             | Zustand + Immer; command-pattern history                                                                                            | Simple, predictable undo/redo.                                                                               |
| Storage           | **IndexedDB** (via Dexie) for doc index, brand kit, settings; **OPFS** (Origin Private File System) for image blobs and asset packs | Large, fast, persistent. Call `navigator.storage.persist()` so the browser doesn't evict designs.            |
| Files             | File System Access API (save/open `.atelier` in place); falls back to download/upload on Firefox/Safari                             | Real files when possible.                                                                                    |
| `.atelier` format | ZIP (`document.json` + `/assets`) via `fflate`                                                                                      | Portable, small, fast in the browser.                                                                        |
| Raster export     | Canvas `toBlob`, offscreen render at target DPI                                                                                     | Fast.                                                                                                        |
| Vector export     | SVG from our doc model; PDF via **pdf-lib** + **svg2pdf.js**, fonts embedded                                                        | Vector, print-ready.                                                                                         |
| Heavy work        | Web Workers + Comlink                                                                                                               | Keeps the UI smooth during export and AI.                                                                    |
| AI inference      | **onnxruntime-web** (WebGPU, WASM fallback)                                                                                         | Background removal (ISNet / U²-Net, Apache/MIT).                                                             |
| Video/GIF         | ffmpeg.wasm (lazy-loaded pack)                                                                                                      | Animated exports.                                                                                            |
| Testing           | Vitest, Playwright (including an offline-mode e2e)                                                                                  |                                                                                                              |
| Distribution      | Static build: self-host anywhere, `npx atelier` local server, Docker image, AUR package                                             | Users can run it entirely on their own machine.                                                              |

**Desktop wrapper (later, optional):** the same build can be wrapped in Tauri 2 for native file dialogs and a real app icon. The code goes through a `platform/` interface so this needs no rewrite.

**Alternatives considered:** Konva (great perf, weaker text editing), tldraw (license isn't open source for commercial use), Polotno (commercial SDK). Penpot is open source but needs a server and is closer to Figma than Canva.

## 3. Architecture

```mermaid
flowchart LR
  subgraph Main["Main thread (React)"]
    UI["Panels: Templates, Elements, Text, Uploads, Brand, Layers"]
    Editor["Editor Core (Fabric.js wrapper)"]
    Store["Doc Store + History (Zustand)"]
    UI --> Store
    Store <--> Editor
  end
  subgraph Platform["platform/ interface"]
    Storage["Storage: IndexedDB + OPFS"]
    Files["Files: FS Access API / download"]
  end
  subgraph Workers["Web Workers"]
    Export["Export: PNG / SVG / PDF"]
    AI["onnxruntime-web (bg removal)"]
    FF["ffmpeg.wasm"]
  end
  SW["Service Worker (precache + asset packs)"]
  Store --> Storage
  Store --> Files
  Editor -- "doc JSON" --> Export
  UI -- "image bytes" --> AI
  Export --> FF
  SW -. "serves app + assets offline" .-> Main
```

### Document model (our own schema, not raw Fabric JSON)

Keeping our own schema decouples us from Fabric and keeps files stable across versions.

```ts
interface Doc {
  id;
  version;
  title;
  pages: Page[];
  assets: Record<AssetId, AssetMeta>;
  brandKitId?;
}
interface Page {
  id;
  width;
  height;
  unit: 'px' | 'mm' | 'in';
  background: Fill;
  elements: Element[];
}
type Element = TextEl | ImageEl | ShapeEl | SvgEl | FrameEl | GroupEl | LineEl;
// common: id, x, y, w, h, rotation, opacity, locked, hidden, name, effects[]
```

Adapters: `docToFabric()` / `fabricToDoc()`; `docToSvg()` for export. Schema migrations are versioned.

### Offline guarantees

- Service worker precaches 100% of the app shell, fonts, icons, and templates on first load. The UI shows a "Ready offline" badge.
- Strict CSP: `default-src 'self'; connect-src 'self'`. No third-party origins anywhere.
- CI check fails if built output references external URLs (fonts.googleapis, CDNs, analytics).
- Playwright e2e runs the full create → edit → export flow with the network disabled.
- No telemetry, no update pings. Updates happen only when the user reloads from their host.

### Asset packs

Large optional content (photo packs, AI models, ffmpeg) comes as `.atelierpack` files: zips with a manifest. The user drops one onto the app and it unpacks into OPFS. No network needed. A host can also serve packs from the same origin so they can be fetched once and cached.

## 4. Bundled Content (all OSS/CC0)

| Asset                               | Source                                                                      | License      |
| ----------------------------------- | --------------------------------------------------------------------------- | ------------ |
| Fonts (~80 curated families, WOFF2) | Google Fonts repo (Inter, Montserrat, Playfair, Poppins, Bebas Neue, Lora…) | OFL / Apache |
| Icons                               | Lucide, Tabler, Phosphor                                                    | MIT/ISC      |
| Illustrations                       | Open Peeps, Humaaans, Open Doodles                                          | CC0          |
| Shapes/stickers                     | Hand-built SVG set                                                          | CC0 (ours)   |
| Photos (optional pack)              | Curated CC0-only set                                                        | CC0          |
| Templates                           | Authored in-house, ~50 at launch                                            | CC0 (ours)   |
| BG-removal model (pack)             | ISNet-general / U²-Net (ONNX)                                               | Apache-2.0   |

**Precache budget:** core app + fonts + icons + templates under ~40 MB. Everything bigger ships as a pack.

## 5. Project Layout

```
atelier/
├─ src/
│  ├─ app/                 # routes: Home, Editor
│  ├─ editor/              # Fabric wrapper, tools, snapping, history
│  ├─ model/               # Doc schema, adapters, migrations
│  ├─ panels/              # sidebar panels
│  ├─ components/          # UI primitives
│  ├─ platform/            # storage, files, clipboard (web impl; Tauri impl later)
│  ├─ workers/             # export, ai, ffmpeg workers
│  └─ sw/                  # service worker customizations
├─ public/
│  └─ assets/              # fonts, icons, illustrations, templates (precached)
├─ packs/                  # build scripts for optional .atelierpack files
├─ scripts/                # asset fetch, license audit, offline URL check
└─ docs/
```

## 6. Milestones

| #        | Milestone                                    | Deliverables                                                                                         | Est.     |
| -------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------- |
| M0       | Scaffold                                     | Vite + React + TS + Tailwind, PWA plugin + manifest, CSP, lint/format, CI, offline URL check         | 1–2 days |
| M1       | Canvas core                                  | Doc schema, Fabric wrapper, add/select/transform, layers, undo/redo                                  | 1–2 wks  |
| M2       | Text & fonts                                 | Textbox editing, self-hosted font bundle + picker, text styles panel                                 | 1 wk     |
| M3       | Images & elements                            | Upload/paste, crop, filters, frames/masks, shapes, icons, illustrations                              | 1–2 wks  |
| M4       | Pages, snapping, alignment                   | Multi-page, smart guides, align/distribute, rulers                                                   | 1 wk     |
| M5       | Persistence                                  | IndexedDB/OPFS storage, autosave, recents home, `.atelier` import/export, persistent-storage request | 1 wk     |
| M6       | Export                                       | PNG/JPG/SVG/PDF in a worker (vector, bleed, DPI), export all pages as ZIP                            | 1 wk     |
| M7       | Templates                                    | Template format, searchable browser, 50 templates, size presets                                      | 1–2 wks  |
| **v0.1** | **Release**                                  | Static build, Docker image, `npx atelier`, offline e2e green                                         | n/a      |
| M8       | Brand kit + BG removal                       | Asset-pack system, onnxruntime-web pipeline                                                          | 1–2 wks  |
| M9       | Charts, QR, tables, animated export          | ffmpeg.wasm pack                                                                                     | 2–3 wks  |
| M10      | Plugin API, AI packs, optional Tauri wrapper |                                                                                                      | ongoing  |

## 7. Key Risks

- **Browser storage eviction** → request persistent storage, warn when it's denied, and nudge users to export `.atelier` backups.
- **Safari/Firefox gaps** (no File System Access API, OPFS quirks, limited WebGPU) → feature-detect, fall back to download/upload and WASM, and test on all three.
- **Text fidelity between canvas and PDF/SVG export** → export through one SVG path, embed fonts, golden-image tests.
- **Fabric.js perf with big docs** → one canvas per page, object caching, virtualize offscreen pages.
- **Precache size** → strict budget, lazy packs, WOFF2 subsets.
- **Asset licensing** → `scripts/license-audit` generates `THIRD_PARTY.md`. Accept only CC0/OFL/MIT/Apache.
- **Template quality** is what makes Canva feel like Canva → budget real design time and keep templates data-driven so the community can contribute.

## 8. Decisions

| Decision      | Choice                                         |
| ------------- | ---------------------------------------------- |
| Name          | **Atelier**                                    |
| License       | **AGPL-3.0**                                   |
| Platform      | **Offline PWA** (Tauri wrapper optional later) |
| Canvas engine | Fabric.js v6                                   |
