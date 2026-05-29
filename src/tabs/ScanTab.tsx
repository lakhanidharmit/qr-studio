/**
 * Scan Tab — QR code scanning view.
 *
 * Provides two scan actions:
 * - "Scan Page" captures the visible page and scans page visuals.
 * - "Paste" reads an image from the clipboard and scans it.
 *
 * Results are displayed in a scrollable list with copy/open actions.
 */

import { useCallback, useEffect, useState } from "react";
import { Clipboard, ScanLine, Square } from "lucide-react";
import { COPY_FEEDBACK_DURATION_MS } from "../constants";
import { ResultList } from "../components/ResultList";
import { ScanProgress } from "../components/ScanProgress";
import { useScanController } from "../hooks/useScanController";
import { sanitizeText } from "../utils/text";

interface ScanTabProps {
  /** Whether this tab is currently visible — used to auto-stop scans. */
  isActive: boolean;
}

export const ScanTab = ({ isActive }: ScanTabProps) => {
  const [copiedResult, setCopiedResult] = useState("");
  const {
    scanResults,
    scanMessage,
    scanProgress,
    scanStarted,
    isScanning,
    scanCurrentPage,
    scanClipboard,
    stopScan,
  } = useScanController();

  /* Stop any running scan when the tab becomes inactive or unmounts. */
  useEffect(() => {
    if (!isActive) stopScan();
    return stopScan;
  }, [isActive, stopScan]);

  /** Copy a decoded result to the clipboard with visual feedback. */
  const copyResultText = useCallback(async (value: string) => {
    const sanitizedValue = sanitizeText(value);
    if (!sanitizedValue) return;

    try {
      await navigator.clipboard.writeText(sanitizedValue);
      setCopiedResult(sanitizedValue);
      window.setTimeout(() => setCopiedResult(""), COPY_FEEDBACK_DURATION_MS);
    } catch {
      setCopiedResult("");
    }
  }, []);

  /** Stop any running scan, then scan the clipboard image. */
  const handlePaste = () => {
    stopScan();
    void scanClipboard();
  };

  return (
    <>
      <div
        className={`scan-actions ${scanStarted ? "active" : "idle"} ${
          isScanning ? "scanning" : ""
        }`}
      >
        <button
          type="button"
          onClick={isScanning ? stopScan : () => void scanCurrentPage()}
        >
          {isScanning ? <Square size={17} /> : <ScanLine size={17} />}
          {isScanning ? "Stop Scan" : "Scan Page"}
        </button>
        <button type="button" onClick={handlePaste}>
          <Clipboard size={17} />
          Paste
        </button>
      </div>

      <ScanProgress progress={scanProgress} />
      {scanMessage ? <p className="scan-message">{scanMessage}</p> : null}
      <ResultList
        values={scanResults}
        onCopyText={(value) => void copyResultText(value)}
        copiedValue={copiedResult}
      />
    </>
  );
};
