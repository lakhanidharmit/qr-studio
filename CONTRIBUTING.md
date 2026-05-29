# Contributing to QR Studio

Thanks for your interest in contributing! Please read this guide before opening a PR.

## Development Setup

**Requirements:** Node.js 22+, Yarn 1.x

```bash
git clone https://github.com/lakhanidharmit/qr-studio.git
cd qr-studio
yarn install
yarn dev          # start Vite dev server
```

Load the extension in your browser:
- **Firefox:** `about:debugging` ? This Firefox ? Load Temporary Add-on ? select `dist-firefox/manifest.json` (run `yarn build:firefox` first)
- **Chrome:** `chrome://extensions` ? Developer mode ? Load unpacked ? select `dist-chrome/` (run `yarn build:chrome` first)

## Before Every Commit

```bash
yarn validate     # lint + format check + typecheck — must pass with zero warnings
yarn build        # both Firefox and Chrome builds must succeed
```

## Coding Standards

This project enforces strict standards automatically via ESLint, Prettier, and TypeScript strict mode.
The full set of rules is documented in [`AGENTS.md`](AGENTS.md). Key points:

- **No `any` types** — use `unknown` + type guards
- **No `function` keyword** — use `const` arrow functions
- **No raw `chrome.*` or `browser.*`** — use `webextension-polyfill` via `browserApi.ts`
- **All user-visible text** must pass through `sanitizeText()`
- **All URLs opened** must pass through `getSafeHttpUrl()`
- Every new function needs a JSDoc comment
- Magic numbers belong in `src/constants.ts`, shared types in `src/types.ts`

## Pull Requests

- Open one PR per logical change
- Fill in the PR template completely
- Link any related issues with `Closes #123`
- Changes to `public/manifest.json` require approval from the repo owner (enforced by CODEOWNERS)

## Reporting Issues

Use the issue templates:
- **Bug:** Something broken or behaving incorrectly
- **Feature:** A new capability or improvement

For security vulnerabilities, see [`SECURITY.md`](SECURITY.md) — do not open a public issue.
