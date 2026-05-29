# AGENTS.md — AI Agent Instructions for QR Studio

> **This file is the single source of truth for all AI coding agents working on this project.**
> Read this file in full before making any changes.

---

## Project Identity

- **Name:** QR Studio
- **Type:** Manifest V3 browser extension (Chrome + Firefox)
- **Stack:** React 19, TypeScript (strict), Vite 7, CSS
- **Package Manager:** Yarn 1.x (never use npm)
- **Licence:** MIT
- **Author:** Dharmit Lakhani
- **Status:** AI-generated open-source project

---

## Coding Standards (Mandatory)

### TypeScript

- **Strict mode** — `strict: true` in `tsconfig.json`.
- **No `any` type** — ever. Use `unknown` + type guards when the type is truly dynamic.
- All function parameters, return types (where non-trivial), and component props **must** have explicit types.
- Use `interface` for object shapes. Use `type` only for unions, intersections, or mapped types.
- Use `enum` for fixed sets of string/number constants (e.g. `RootView`, `SourceMode`).
- Define all shared types in `src/types.ts`.
- **Always use `const` arrow functions** — never use the `function` keyword for declarations. Exception: object method shorthands within return values (e.g. Vite plugin hooks).

### Variables & Constants

- All magic numbers, colours, size limits, timing values, and feature flags go in `src/constants.ts`.
- Variable names must be **human-readable**: `scanProgress`, not `sp`; `maxQrResults`, not `mqr`.
- Boolean variables/props start with `is`, `has`, `can`, `should` (e.g. `isScanning`, `canExport`).

### Code Organisation

- Keep files **small and focused**. One component/hook/service per file.
- Split functions longer than ~50 lines into well-named helpers.
- Group related code with section comments: `/* --- Section Name --- */`.

### Comments & Documentation

- Every file starts with a JSDoc block explaining its purpose.
- Every exported function has a JSDoc comment.
- Every non-trivial internal helper has a JSDoc or `/** ... */` comment.
- Inline comments explain _why_, not _what_.
- **After editing any function, update its JSDoc** if the behaviour changed.
- **After adding/removing/changing a feature, update all relevant comments** in the same PR.

### Browser API

- Use `webextension-polyfill` (`import browser from "webextension-polyfill"`) for all extension API calls.
- Never use raw `chrome.*` or `browser.*` globals in source code.
- The `browserApi.ts` service is the single gateway to extension APIs.

### Styling

- Plain CSS in `src/styles.css` — no CSS-in-JS.
- Use CSS custom properties for theming when possible.
- Respect `prefers-reduced-motion`.

### Linting & Formatting

- **ESLint** with `typescript-eslint` strict + `eslint-config-prettier`.
- **Prettier** with the config in `.prettierrc`.
- `--max-warnings 0` — zero warnings allowed.
- Pre-commit hook via **Husky** + **lint-staged** runs ESLint + Prettier on staged files.

### Build & Validation

Before every commit, ensure:

```bash
yarn validate   # lint + format:check + typecheck
yarn build      # firefox + chrome builds
```

Fix **all** ESLint errors, Prettier violations, TypeScript errors, and webextension-polyfill warnings before committing.

---

## Architecture

```
src/
  types.ts          — All shared interfaces, enums, type aliases
  constants.ts      — All magic numbers, colours, limits, re-exported enums
  main.tsx          — React entry point
  App.tsx           — Root component with view state
  styles.css        — All styles

  components/       — Reusable UI components (ModeSwitch, PlaceholderPanel, etc.)
  hooks/            — React hooks (useActiveTabUrl, useQrCanvas, useScanController)
  services/         — Browser API wrappers and business logic (browserApi, pageVisuals, qrScanner)
  tabs/             — Top-level tab views (GenerateTab, ScanTab)
  utils/            — Pure utility functions (text sanitisation)

scripts/            — Node.js build scripts (postbuild-chrome, create-archives)
public/             — Static assets copied to dist (manifest.json, icons)
```

---

## Extension Capabilities

### Generate Tab

- Generate QR code from active tab URL or custom text input.
- Download as PNG or copy to clipboard.
- Real-time preview on canvas.

### Scan Tab

- Capture visible page screenshot and scan for QR codes.
- Collect and scan page visuals (canvas, SVG, img, CSS backgrounds).
- Scan clipboard images for QR codes.
- Display results with Open URL / Copy Text actions.
- Cancellable scan with progress bar.

### QR Scanning Strategy

1. Try native `BarcodeDetector` API first.
2. Fall back to jsQR on full-size scaled image.
3. Fall back to tiled crop scanning at 2×2, 3×3, 4×4, 5×5, 6×6, 8×8 grids with 40% overlap.
4. All strategies are always run (up to `MAX_QR_RESULTS`) — no early exits between strategies or grid levels.

### Build Pipeline

- `yarn build:firefox` — Vite build to `dist-firefox/`.
- `yarn build:chrome` — Copies Firefox build, removes `browser_specific_settings` from manifest.
- `yarn package` — Creates source + Firefox + Chrome zip archives.

---

## Rules for AI Agents

1. **Read this file first** before any task.
2. **Read `PROJECT_CONTEXT.md`** for detailed feature documentation.
3. **Never introduce `any`** — use proper types or `unknown`.
4. **Never use `npm`** — this project uses `yarn`.
5. **Never use raw `chrome.*` or `browser.*`** — use `webextension-polyfill`.
6. **Run `yarn validate`** after every change.
7. **Keep `AGENTS.md` and `PROJECT_CONTEXT.md` updated** when adding features, changing architecture, or modifying build steps.
8. **Keep `README.md` updated** when adding user-facing features or changing setup instructions.
9. **Do not add unnecessary dependencies.** Justify new packages.
10. **Do not over-engineer.** Keep the codebase simple and direct.
11. **Do not use deprecated APIs** or libraries with known vulnerabilities.
12. **Test cross-browser** — ensure both Firefox and Chrome builds work.
13. **Follow the existing patterns** — look at how similar code is structured before adding new code.
14. **All text displayed to users must be sanitised** through `sanitizeText()`.
15. **All URLs opened must pass through `getSafeHttpUrl()`** — only `http:` and `https:` allowed.
16. **Always use `const` arrow functions** — never use the `function` keyword. The only exception is object method shorthand syntax (e.g. Vite plugin hooks).
17. **Update comments after edits** — when modifying a function's behaviour, update its JSDoc and any related inline comments in the same change.
18. **Never commit sensitive data** — API keys, tokens, and secrets must never appear in source. The manifest file (`public/manifest.json`) is protected via `.github/CODEOWNERS` and requires repo-owner approval for changes.

---

## Updating Documentation Checklist

When you add or change a feature:

- [ ] Update `PROJECT_CONTEXT.md` with the new capability.
- [ ] Update `README.md` if user-facing.
- [ ] Update this `AGENTS.md` if architecture or standards change.
- [ ] Update `src/types.ts` if new types are needed.
- [ ] Update `src/constants.ts` if new constants are needed.
