/**
 * Hook that orchestrates page scanning and clipboard scanning for QR codes.
 *
 * Manages scan lifecycle (start → progress → stop/finish), cancellation
 * tokens, and result deduplication.
 */

import { useCallback, useRef, useState } from "react";
import { MAX_QR_RESULTS, SCAN_PROGRESS } from "../constants";
import type { ScanControllerState, ScanProgressState, ScanToken } from "../types";
import { captureVisiblePage } from "../services/browserApi";
import { getPageVisualSources } from "../services/pageVisuals";
import {
  decodeImageBlob,
  decodeImageSource,
  decodeImageUrl,
} from "../services/qrScanner";
import { addUniqueResult, appendUniqueValues } from "../utils/text";

/** Initial (hidden) progress bar state. */
const INITIAL_PROGRESS: ScanProgressState = {
  label: "",
  value: 0,
  visible: false,
};

export const useScanController = (): ScanControllerState => {
  const scanTokenRef = useRef<ScanToken | null>(null);
  const [scanResults, setScanResults] = useState<string[]>([]);
  const [scanMessage, setScanMessage] = useState("");
  const [scanProgress, setScanProgress] = useState<ScanProgressState>(INITIAL_PROGRESS);
  const [scanStarted, setScanStarted] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  /* ---------------------------------------------------------------- */
  /*  Internal helpers                                                */
  /* ---------------------------------------------------------------- */

  /** Check whether a given token is still the active scan. */
  const isScanActive = useCallback(
    (token: ScanToken): boolean => scanTokenRef.current === token && !token.cancelled,
    []
  );

  /** Clamp and set the progress bar state. */
  const updateScanProgress = useCallback((value: number, label: string): void => {
    setScanProgress({
      label,
      value: Math.max(0, Math.min(SCAN_PROGRESS.complete, Math.round(value))),
      visible: true,
    });
  }, []);

  /** Push newly decoded values into the result list, skipping duplicates. */
  const pushDecodedValues = useCallback((values: string[]): void => {
    const nextResults = values.filter(Boolean);
    if (!nextResults.length) return;

    setScanResults((previousResults) => {
      const displayResults = appendUniqueValues(previousResults, nextResults);
      const count = displayResults.length;
      setScanMessage(`${count} QR code${count === 1 ? "" : "s"} found.`);
      return displayResults;
    });
  }, []);

  /** Reset state and return a fresh cancellation token. */
  const beginScan = useCallback((): ScanToken => {
    const token: ScanToken = { cancelled: false };
    scanTokenRef.current = token;
    setScanStarted(true);
    setIsScanning(true);
    setScanResults([]);
    setScanMessage("");
    return token;
  }, []);

  /** Cancel the currently running scan. */
  const stopScan = useCallback((): void => {
    if (scanTokenRef.current) {
      scanTokenRef.current.cancelled = true;
    }
    setIsScanning(false);
    setScanMessage((message) => message || "Scan stopped.");
    updateScanProgress(SCAN_PROGRESS.complete, "Scan stopped");
  }, [updateScanProgress]);

  /** Mark the scan as complete if the token is still active. */
  const finishScan = useCallback(
    (token: ScanToken, label = "Scan complete"): void => {
      if (!isScanActive(token)) return;
      setIsScanning(false);
      updateScanProgress(SCAN_PROGRESS.complete, label);
    },
    [isScanActive, updateScanProgress]
  );

  /* ---------------------------------------------------------------- */
  /*  Public scan actions                                             */
  /* ---------------------------------------------------------------- */

  /** Capture the visible page, then scan page visuals for QR codes. */
  const scanCurrentPage = useCallback(async (): Promise<void> => {
    const token = beginScan();
    const results: string[] = [];
    const seen = new Set<string>();

    setScanMessage("Scanning visible page...");
    updateScanProgress(SCAN_PROGRESS.captureStart, "Capturing visible page");

    try {
      /* Step 1 — screenshot */
      const dataUrl = await captureVisiblePage();
      if (!isScanActive(token)) return;

      updateScanProgress(SCAN_PROGRESS.screenshotDecode, "Scanning screenshot");
      const screenshotResults = await decodeImageUrl(dataUrl);
      if (!isScanActive(token)) return;

      screenshotResults.forEach((value) => addUniqueResult(results, seen, value));
      pushDecodedValues(results);

      /* Step 2 — page visuals */
      updateScanProgress(SCAN_PROGRESS.collectVisuals, "Collecting page visuals");
      const pageVisualSources = await getPageVisualSources();
      if (!isScanActive(token)) return;

      const visualCount = pageVisualSources.length;
      updateScanProgress(
        SCAN_PROGRESS.visualScanStart,
        `${visualCount} visual${visualCount === 1 ? "" : "s"} found`
      );

      /* Step 3 — scan each visual */
      for (const [index, source] of pageVisualSources.entries()) {
        if (!isScanActive(token) || results.length >= MAX_QR_RESULTS) break;

        const imageProgress =
          SCAN_PROGRESS.visualScanStart +
          ((index + 1) / Math.max(1, visualCount)) * SCAN_PROGRESS.visualScanRange;

        updateScanProgress(
          imageProgress,
          `Scanning visual ${index + 1} of ${visualCount}`
        );

        try {
          const imageResults = await decodeImageSource(source);
          if (!isScanActive(token)) return;

          const previousCount = results.length;
          imageResults.forEach((value) => addUniqueResult(results, seen, value));
          if (results.length > previousCount) {
            pushDecodedValues(results);
          }
        } catch {
          /* Some page visuals are intentionally not readable by extensions. */
        }
      }

      if (!results.length) {
        setScanMessage("No QR code found.");
      }

      finishScan(token);
    } catch {
      if (!isScanActive(token)) return;
      setScanResults([]);
      setScanMessage("Could not scan this page.");
      finishScan(token, "Scan failed");
    }
  }, [beginScan, finishScan, isScanActive, pushDecodedValues, updateScanProgress]);

  /** Read an image from the clipboard and scan it for QR codes. */
  const scanClipboard = useCallback(async (): Promise<void> => {
    stopScan();
    const token = beginScan();
    setScanMessage("Reading clipboard...");
    updateScanProgress(SCAN_PROGRESS.clipboardRead, "Reading clipboard");

    try {
      /* navigator.clipboard.read may not exist in all browsers */
      const items = await navigator.clipboard.read();
      if (!isScanActive(token)) return;

      const imageType = items
        .flatMap((item) => item.types.map((type) => ({ item, type })))
        .find(({ type }) => type.startsWith("image/"));

      if (!imageType) {
        setScanMessage("Clipboard does not contain an image.");
        finishScan(token, "No image found");
        return;
      }

      updateScanProgress(SCAN_PROGRESS.clipboardDecode, "Scanning clipboard image");
      const blob = await imageType.item.getType(imageType.type);
      const results = await decodeImageBlob(blob);
      if (!isScanActive(token)) return;

      pushDecodedValues(results);
      if (!results.length) setScanMessage("No QR code found.");
      finishScan(token);
    } catch {
      if (!isScanActive(token)) return;
      setScanResults([]);
      setScanMessage("Could not read an image from clipboard.");
      finishScan(token, "Scan failed");
    }
  }, [
    beginScan,
    finishScan,
    isScanActive,
    pushDecodedValues,
    stopScan,
    updateScanProgress,
  ]);

  return {
    scanResults,
    scanMessage,
    scanProgress,
    scanStarted,
    isScanning,
    scanCurrentPage,
    scanClipboard,
    stopScan,
  };
};
