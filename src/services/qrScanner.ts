/**
 * QR code decoding service.
 *
 * Uses the native BarcodeDetector API where available, then falls back
 * to jsQR for full-image and tiled sub-image scanning.
 *
 * All scanning functions yield to the main thread between heavy
 * operations so the popup UI stays responsive during long scans.
 */

import jsQR, { type QRCode } from "jsqr";
import {
  CROP_GRID_LEVELS,
  CROP_OVERLAP_FACTOR,
  MAX_CROP_SCAN_SIZE,
  MAX_QR_RESULTS,
  MAX_SCAN_DIMENSION,
  MIN_CROP_SCAN_SIZE,
} from "../constants";
import { addUniqueResult } from "../utils/text";

/* ------------------------------------------------------------------ */
/*  Threading helpers                                                 */
/* ------------------------------------------------------------------ */

/**
 * Yield control to the main thread so the browser can repaint and
 * process user events. Prevents the UI from freezing during
 * CPU-intensive jsQR scans.
 */
const yieldToMain = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/* ------------------------------------------------------------------ */
/*  Internal helpers                                                  */
/* ------------------------------------------------------------------ */

/**
 * White-out the area occupied by a detected QR code so subsequent
 * passes of jsQR can find additional codes in the same image.
 */
const maskDetectedArea = (
  context: CanvasRenderingContext2D,
  location: QRCode["location"]
): void => {
  const points = [
    location.topLeftCorner,
    location.topRightCorner,
    location.bottomRightCorner,
    location.bottomLeftCorner,
  ];
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const left = Math.max(0, Math.floor(Math.min(...xs) - 16));
  const top = Math.max(0, Math.floor(Math.min(...ys) - 16));
  const right = Math.ceil(Math.max(...xs) + 16);
  const bottom = Math.ceil(Math.max(...ys) + 16);

  context.fillStyle = "#ffffff";
  context.fillRect(left, top, right - left, bottom - top);
};

/**
 * Create an off-screen canvas with the image drawn at a scaled size.
 */
const createScaledCanvas = (
  imageSource: CanvasImageSource & {
    naturalWidth?: number;
    naturalHeight?: number;
    width: number;
    height: number;
  },
  maxDimension = MAX_SCAN_DIMENSION
): HTMLCanvasElement => {
  const sourceWidth =
    ("naturalWidth" in imageSource ? imageSource.naturalWidth : undefined) ??
    imageSource.width;
  const sourceHeight =
    ("naturalHeight" in imageSource ? imageSource.naturalHeight : undefined) ??
    imageSource.height;
  const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));

  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context) {
    context.imageSmoothingEnabled = false;
    context.drawImage(imageSource, 0, 0, canvas.width, canvas.height);
  }
  return canvas;
};

/**
 * Run jsQR on a canvas once, yielding to the main thread first to
 * keep the UI responsive. Returns the decoded QR or null.
 */
const runJsQrOnce = async (
  context: CanvasRenderingContext2D,
  width: number,
  height: number
): Promise<ReturnType<typeof jsQR>> => {
  await yieldToMain();
  const imageData = context.getImageData(0, 0, width, height);
  return jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth",
  });
};

/**
 * Run jsQR repeatedly on a canvas, masking each found code so the
 * next pass can find additional codes. Yields between each pass.
 */
const scanCanvasWithJsQr = async (
  canvas: HTMLCanvasElement,
  results: string[],
  seen: Set<string>
): Promise<number> => {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context === null) return 0;

  let foundCount = 0;

  for (let index = 0; index < MAX_QR_RESULTS; index += 1) {
    const qr = await runJsQrOnce(context, canvas.width, canvas.height);
    if (!qr?.data) break;

    if (addUniqueResult(results, seen, qr.data)) foundCount += 1;

    maskDetectedArea(context, qr.location);
  }

  return foundCount;
};

/**
 * Tile the image into overlapping crops at multiple grid densities
 * and scan each crop with jsQR. Yields between each tile to keep the
 * UI responsive.
 *
 * Grid levels (2×2 → 5×5) serve two purposes:
 * 1. **Small QR detection** — higher grids effectively "zoom in" on
 *    smaller regions, giving jsQR enough pixel density on tiny codes.
 * 2. **Boundary offset** — different grid sizes produce tile boundaries
 *    at different positions. A QR code split by a 2×2 boundary is
 *    almost certainly fully contained within a 3×3, 4×4, or 5×5 tile.
 *
 * Tiles overlap by ~40 % (`CROP_OVERLAP_FACTOR`) to further reduce
 * the chance of a QR code being bisected at any single grid level.
 *
 * All grid levels are always scanned (up to `MAX_QR_RESULTS`)
 * because a QR code that is invisible at one density may be
 * cleanly contained at another.
 */
const scanCropsWithJsQr = async (
  imageSource: CanvasImageSource & {
    naturalWidth?: number;
    naturalHeight?: number;
    width: number;
    height: number;
  },
  results: string[],
  seen: Set<string>
): Promise<void> => {
  const sourceWidth =
    ("naturalWidth" in imageSource ? imageSource.naturalWidth : undefined) ??
    imageSource.width;
  const sourceHeight =
    ("naturalHeight" in imageSource ? imageSource.naturalHeight : undefined) ??
    imageSource.height;

  for (const grid of CROP_GRID_LEVELS) {
    if (results.length >= MAX_QR_RESULTS) break;

    const cropWidth = sourceWidth / grid;
    const cropHeight = sourceHeight / grid;
    const stepX = cropWidth * CROP_OVERLAP_FACTOR;
    const stepY = cropHeight * CROP_OVERLAP_FACTOR;

    for (
      let top = 0;
      top < sourceHeight && results.length < MAX_QR_RESULTS;
      top += stepY
    ) {
      for (
        let left = 0;
        left < sourceWidth && results.length < MAX_QR_RESULTS;
        left += stepX
      ) {
        const width = Math.min(cropWidth, sourceWidth - left);
        const height = Math.min(cropHeight, sourceHeight - top);
        const longestSide = Math.max(width, height);
        const targetLongestSide = Math.min(
          MAX_CROP_SCAN_SIZE,
          Math.max(MIN_CROP_SCAN_SIZE, longestSide)
        );
        const scale = targetLongestSide / longestSide;

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));

        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) continue;

        context.imageSmoothingEnabled = false;
        context.drawImage(
          imageSource,
          left,
          top,
          width,
          height,
          0,
          0,
          canvas.width,
          canvas.height
        );
        await scanCanvasWithJsQr(canvas, results, seen);
      }
    }
  }
};

/**
 * Try the native BarcodeDetector API before falling back to jsQR.
 * BarcodeDetector runs natively off the main thread, so it does not
 * cause UI freezes.
 */
const scanWithNativeDetector = async (
  imageSource: CanvasImageSource,
  results: string[],
  seen: Set<string>
): Promise<void> => {
  if (!("BarcodeDetector" in window)) return;

  try {
    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector: new (options: { formats: string[] }) => {
          detect: (source: CanvasImageSource) => Promise<Array<{ rawValue: string }>>;
        };
      }
    ).BarcodeDetector;

    const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
    const detections = await detector.detect(imageSource);
    detections.forEach((detection) => {
      addUniqueResult(results, seen, detection.rawValue);
    });
  } catch {
    /* jsQR fallback handles browsers or images unsupported by BarcodeDetector. */
  }
};

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Scan an already-loaded image source for QR codes using all available
 * detection strategies. Yields between heavy steps.
 */
export const readImageQrs = async (imageSource: HTMLImageElement): Promise<string[]> => {
  const results: string[] = [];
  const seen = new Set<string>();

  /* Strategy 1 — native BarcodeDetector (async, off main thread) */
  await scanWithNativeDetector(imageSource, results, seen);

  /* Strategy 2 — jsQR on the full scaled image (with yields) */
  if (results.length < MAX_QR_RESULTS) {
    const scaledCanvas = createScaledCanvas(imageSource);
    await scanCanvasWithJsQr(scaledCanvas, results, seen);
  }

  /* Strategy 3 — jsQR on tiled crops (with yields) */
  if (results.length < MAX_QR_RESULTS) {
    await scanCropsWithJsQr(imageSource, results, seen);
  }
  return results;
};

/**
 * Decode QR codes from an image URL (data URL or blob URL).
 */
export const decodeImageUrl = async (dataUrl: string): Promise<string[]> => {
  const image = new Image();
  image.decoding = "async";
  image.src = dataUrl;
  await image.decode();
  return readImageQrs(image);
};

/**
 * Decode QR codes from an image Blob.
 */
export const decodeImageBlob = async (blob: Blob): Promise<string[]> => {
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await decodeImageUrl(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

/**
 * Decode QR codes from a source URL (data URL or HTTP(S) URL).
 *
 * HTTP(S) sources are fetched without credentials to avoid
 * cross-origin cookie leakage.
 */
export const decodeImageSource = async (source: string): Promise<string[]> => {
  if (source.startsWith("data:image/")) {
    return decodeImageUrl(source);
  }

  const response = await fetch(source, {
    cache: "force-cache",
    credentials: "omit",
  });
  if (!response.ok) return [];

  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) return [];

  return decodeImageBlob(blob);
};
