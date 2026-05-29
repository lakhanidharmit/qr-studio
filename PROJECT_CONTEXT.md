# PROJECT_CONTEXT.md — Full Application Context for QR Studio

> **Purpose:** This file provides complete context on what QR Studio does, how it works,
> and how it is structured. Any LLM or developer can read this file to understand the
> entire application without reading source code.

**Last updated:** 2026-05-29 · **Version:** 1.1.0

---

## Overview

QR Studio is a Manifest V3 browser extension for Chrome and Firefox that:

1. **Generates** QR codes from the active tab URL or custom text.
2. **Exports** generated QR codes as PNG downloads or clipboard copies.
3. **Scans** QR codes from the visible page, page visuals, or clipboard images.
4. **Displays** scan results with Open URL or Copy Text actions.
5. **Sanitises** all user input and decoded content before rendering or navigation.

---

## Technology Stack

| Layer         | Technology                      | Purpose                          |
| ------------- | ------------------------------- | -------------------------------- |
| UI Framework  | React 19                        | Component rendering              |
| Language      | TypeScript (strict, no `any`)   | Type safety                      |
| Build Tool    | Vite 7                          | Dev server + production bundling |
| QR Generation | `qrcode` npm package            | Canvas-based QR rendering        |
| QR Scanning   | `jsqr` + native BarcodeDetector | Image-to-QR decoding             |
| Icons         | `lucide-react`                  | Lightweight SVG icon components  |
| Browser API   | `webextension-polyfill`         | Cross-browser extension API      |
| Linting       | ESLint + typescript-eslint      | Code quality enforcement         |
| Formatting    | Prettier                        | Consistent code style            |
| Git Hooks     | Husky + lint-staged             | Pre-commit quality gates         |

---

## Extension Permissions

| Permission       | Reason                                        |
| ---------------- | --------------------------------------------- |
| `activeTab`      | Read the active tab URL for QR generation     |
| `clipboardRead`  | Read clipboard images for QR scanning         |
| `clipboardWrite` | Copy generated QR images to clipboard         |
| `scripting`      | Inject content script to collect page visuals |
| `tabs`           | Query active tab and capture visible page     |
| `<all_urls>`     | Host permission for scripting injection       |

---

## Feature Details

### Generate Tab

**Flow:**

1. User opens the extension popup.
2. The `useActiveTabUrl` hook queries `browser.tabs` for the active tab URL.
3. User selects "Page" (use tab URL) or "Text" (enter custom text).
4. The `useQrCanvas` hook renders the QR code onto a `<canvas>` using `qrcode.toCanvas()`.
5. User can **Download** (creates an `<a>` element with `canvas.toDataURL()`) or **Copy** (uses `navigator.clipboard.write()` with a `ClipboardItem`).

**Constraints:**

- Maximum input length: 2048 characters (`MAX_TEXT_LENGTH`).
- QR canvas size: 248×248 pixels (`QR_SIZE`).
- Error correction level: M (15%).
- Colours: black modules on white background.

### Scan Tab

**Flow:**

1. User clicks **Scan Page**:
   a. `captureVisiblePage()` takes a PNG screenshot via `browser.tabs.captureVisibleTab()`.
   b. Screenshot is decoded with jsQR (and native BarcodeDetector if available).
   c. `getPageVisualSources()` injects a content script that collects URLs from `<canvas>`, `<svg>`, `<img>`, `<source>`, and CSS `background-image`.
   d. Each visual source is fetched, drawn to a canvas, and scanned.
   e. Results are deduplicated and displayed.
2. User clicks **Paste**:
   a. `navigator.clipboard.read()` retrieves the clipboard image.
   b. Image blob is decoded with jsQR.
3. User clicks **Stop Scan**: cancellation token is set, scan loop exits.

**QR Scanning Strategy (in order):**

1. Native `BarcodeDetector` API (Chrome 83+, some Firefox versions).
2. jsQR on the full image scaled to ≤1800px longest side.
3. jsQR on tiled crops at 2×2, 3×3, 4×4 grids with 28% overlap.

**Multi-QR Detection:**
After finding a QR code, the detected area is masked with white paint
and jsQR is run again on the same canvas. This repeats up to `MAX_QR_RESULTS` (10) times.

**Constraints:**

- Maximum page visuals collected: 60 (`MAX_PAGE_VISUALS`).
- Maximum QR results per scan: 10 (`MAX_QR_RESULTS`).
- Crop scan sizes: 640–1200px per tile.

### Security

- **Text sanitisation:** All input/output passes through `sanitizeText()` which strips control characters (NUL, DEL, C0/C1), trims, and truncates.
- **URL safety:** `getSafeHttpUrl()` only allows `http:` and `https:` protocols. `javascript:`, `data:`, and other schemes are blocked.
- **Credential isolation:** Image fetches use `credentials: "omit"` to prevent cookie leakage.
- **No external data transmission:** The extension only communicates with the active page and clipboard. No analytics, telemetry, or third-party servers.

---

## File Structure

```
qr-studio/
├── AGENTS.md               — AI agent coding instructions and SOPs
├── PROJECT_CONTEXT.md      — This file (full application context)
├── README.md               — User-facing documentation
├── LICENSE                  — MIT licence
├── package.json            — Dependencies, scripts, lint-staged config
├── tsconfig.json           — TypeScript config for source code
├── tsconfig.node.json      — TypeScript config for build scripts
├── vite.config.js          — Vite build configuration
├── eslint.config.js        — ESLint configuration
├── .prettierrc             — Prettier configuration
├── .prettierignore         — Prettier ignore patterns
├── .gitignore              — Git ignore patterns
├── index.html              — Extension popup HTML shell
├── vite-env.d.ts           — Vite type declarations
│
├── public/
│   ├── manifest.json       — WebExtension Manifest V3
│   └── images/             — Extension icons (16–128px)
│
├── scripts/
│   ├── postbuild-chrome.js — Copies dist-firefox → dist-chrome, patches manifest
│   └── create-archives.js  — Creates source/firefox/chrome zip archives
│
└── src/
    ├── types.ts            — All shared interfaces, enums, type aliases
    ├── constants.ts        — All magic numbers, colours, size limits
    ├── main.tsx            — React mount point
    ├── App.tsx             — Root component with view/source mode state
    ├── styles.css          — All application styles
    │
    ├── components/
    │   ├── ModeSwitch.tsx      — Generic toggle switch (tab-list)
    │   ├── PlaceholderPanel.tsx — Empty-state display
    │   ├── ResultList.tsx       — Decoded QR results list
    │   └── ScanProgress.tsx     — Scan progress bar
    │
    ├── hooks/
    │   ├── useActiveTabUrl.ts     — Fetches active tab URL
    │   ├── useQrCanvas.ts         — Renders QR to canvas
    │   └── useScanController.ts   — Orchestrates page/clipboard scanning
    │
    ├── services/
    │   ├── browserApi.ts     — webextension-polyfill wrappers
    │   ├── pageVisuals.ts    — Page visual source collection
    │   └── qrScanner.ts      — QR decoding with jsQR + BarcodeDetector
    │
    ├── tabs/
    │   ├── GenerateTab.tsx   — QR code generation view
    │   └── ScanTab.tsx       — QR code scanning view
    │
    └── utils/
        └── text.ts           — Sanitisation + deduplication utilities
```

---

## Build Pipeline

| Command              | Action                                                           |
| -------------------- | ---------------------------------------------------------------- |
| `yarn dev`           | Start Vite dev server at `http://127.0.0.1:5173`                 |
| `yarn validate`      | Run ESLint + Prettier check + TypeScript type check              |
| `yarn build:firefox` | Production build → `dist-firefox/`                               |
| `yarn build:chrome`  | Build Firefox first, then copy + patch manifest → `dist-chrome/` |
| `yarn build`         | Build both Firefox and Chrome                                    |
| `yarn package`       | Create zip archives for source, Firefox, and Chrome              |
| `yarn check`         | Full validation + build                                          |

---

## Development Notes

- The extension popup is 360px wide with a minimum height of 444px.
- All state lives in React hooks — no external state management library.
- The scan controller uses a cancellation token pattern (mutable `{ cancelled: boolean }` ref) to allow mid-scan abort.
- Page visual collection runs as an injected content script via `browser.scripting.executeScript` — the function must be self-contained (no imports).
- The `create-archives.js` script uses PowerShell `Compress-Archive` on Windows.

---

## AI-Generated Disclosure

This extension was created with AI assistance. All code, documentation, and configuration
files were generated or refined using AI tools. Contributions from humans are welcome
and encouraged under the MIT licence.
