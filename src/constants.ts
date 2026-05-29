/**
 * Application-wide constants for QR Studio.
 *
 * All magic numbers, size limits, and configuration values are
 * centralised here so they can be tuned from a single location.
 */

/* ------------------------------------------------------------------ */
/*  Re-exported enums (defined in types.ts for single-source-of-truth)*/
/* ------------------------------------------------------------------ */

export { RootView, SourceMode } from "./types";

/* ------------------------------------------------------------------ */
/*  Application metadata                                              */
/* ------------------------------------------------------------------ */

/** Display name shown in the extension header. */
export const APP_NAME = "QR Studio";

/* ------------------------------------------------------------------ */
/*  QR generation                                                     */
/* ------------------------------------------------------------------ */

/** Canvas pixel dimensions for the generated QR code (width = height). */
export const QR_SIZE = 248;

/** Maximum character length accepted for QR input text. */
export const MAX_TEXT_LENGTH = 2048;

/* ------------------------------------------------------------------ */
/*  QR scanning                                                       */
/* ------------------------------------------------------------------ */

/** Maximum number of unique QR results kept per scan session. */
export const MAX_QR_RESULTS = 25;

/** Maximum number of page visual sources collected for scanning. */
export const MAX_PAGE_VISUALS = 200;

/** Longest side (px) an image is scaled down to before full-image scan. */
export const MAX_SCAN_DIMENSION = 1800;

/** Minimum crop tile size (px) used during tiled sub-image scanning. */
export const MIN_CROP_SCAN_SIZE = 480;

/** Maximum crop tile size (px) used during tiled sub-image scanning. */
export const MAX_CROP_SCAN_SIZE = 1200;

/**
 * Grid densities used for tiled crop scanning (e.g. 2 = 2×2, 8 = 8×8).
 * Higher values detect smaller QR codes. Different grid sizes also
 * create naturally offset tile boundaries, so a QR that straddles a
 * 2×2 boundary is likely fully contained within a 3×3 or 4×4 tile.
 *
 * Level 7 is skipped because 6 and 8 already cover its boundary
 * patterns while saving ~150 tiles.
 */
export const CROP_GRID_LEVELS = [2, 3, 4, 5, 6, 8] as const;

/**
 * Step factor for tile overlap during crop scanning.
 * 0.60 = tiles overlap by ~40 %, which greatly reduces the chance
 * of a QR code being split across two tiles at any grid level.
 */
export const CROP_OVERLAP_FACTOR = 0.6;

/* ------------------------------------------------------------------ */
/*  UI timing                                                         */
/* ------------------------------------------------------------------ */

/** Duration (ms) to show the "Copied" confirmation state. */
export const COPY_FEEDBACK_DURATION_MS = 1400;

/* ------------------------------------------------------------------ */
/*  Colours (CSS-ready hex values)                                    */
/* ------------------------------------------------------------------ */

export const COLORS = {
  /** QR code dark module colour */
  qrDark: "#000000",
  /** QR code light module colour */
  qrLight: "#ffffff",
  /** Fallback error text rendered on the canvas */
  canvasErrorText: "#111111",
} as const;

/* ------------------------------------------------------------------ */
/*  Scan progress checkpoints (percentage values)                     */
/* ------------------------------------------------------------------ */

export const SCAN_PROGRESS = {
  /** Initial capture step */
  captureStart: 8,
  /** Screenshot decode step */
  screenshotDecode: 20,
  /** Collecting page visual sources */
  collectVisuals: 34,
  /** First visual scan begins */
  visualScanStart: 42,
  /** Percentage range allocated to visual scanning (added to visualScanStart) */
  visualScanRange: 50,
  /** Clipboard read step */
  clipboardRead: 12,
  /** Clipboard image decode step */
  clipboardDecode: 58,
  /** Completion */
  complete: 100,
} as const;
