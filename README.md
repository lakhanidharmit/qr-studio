# QR Studio

> **AI-Generated Project** — This extension was created with AI assistance. Contributions welcome under the MIT licence.

QR Studio is a Manifest V3 browser extension for Chrome and Firefox. It generates clean black-on-white QR codes and scans QR codes from the current page or clipboard images.

## Features

- Generate a QR code for the active tab URL.
- Generate a QR code from custom text or a URL.
- Download the generated QR code as a PNG.
- Copy the generated QR code image to the clipboard.
- Scan the visible page first, then scan rendered page visuals such as canvas, SVG, images, and background images.
- Stop an in-progress page scan while keeping any QR codes already found.
- Paste an image from the clipboard and decode QR content.
- Show decoded URLs with an Open URL action.
- Show decoded non-URL text with a Copy Text action.
- Sanitize generated and decoded text before rendering or opening URLs.

## Tech Stack

- **React 19** with TypeScript (strict mode, no `any`)
- **Vite 7** for development and production builds
- **webextension-polyfill** for cross-browser API compatibility
- **jsqr** + native BarcodeDetector for QR code scanning
- **qrcode** for QR code generation
- **lucide-react** for icons
- **ESLint** + **Prettier** + **Husky** for code quality

## Project Structure

```text
src/
  types.ts         Shared interfaces, enums, and type aliases
  constants.ts     All magic numbers, colours, and size limits
  components/      Shared UI components (ModeSwitch, PlaceholderPanel, etc.)
  hooks/           React hooks (useActiveTabUrl, useQrCanvas, useScanController)
  services/        Browser API wrappers, page visual collection, QR decoding
  tabs/            Generate and Scan tab views
  utils/           Text sanitisation and deduplication
```

For full application context, see [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md).
For AI agent coding instructions, see [AGENTS.md](AGENTS.md).

## Getting Started

### Requirements

- Node.js (LTS recommended)
- Yarn 1.x

### Setup

```bash
yarn install
```

### Development

```bash
yarn dev
```

Opens the popup UI at `http://127.0.0.1:5173`. For full extension testing, build and load into your browser.

### Validation

```bash
yarn validate    # ESLint + Prettier check + TypeScript type check
```

### Building

```bash
yarn build           # Build both Firefox and Chrome
yarn build:firefox   # Firefox only → dist-firefox/
yarn build:chrome    # Chrome only → dist-chrome/
```

### Packaging

```bash
yarn package    # Create source + Firefox + Chrome zip archives
```

## Build Outputs

- `dist-firefox`: Firefox MV3 extension with `browser_specific_settings`.
- `dist-chrome`: Chrome MV3 extension with Chrome-only manifest fields.
- `qr-studio-v*-firefox.zip`: Firefox package.
- `qr-studio-v*-chrome.zip`: Chrome package.
- `qr-studio-v*-source.zip`: Source package.

Load `dist-chrome` or `dist-firefox` as an unpacked extension during development.

## Contributing

Contributions are welcome! Please ensure your changes pass `yarn validate` before submitting a pull request.

## Licence

[MIT](LICENSE) © Dharmit Lakhani
