/**
 * Progress bar component displayed during QR code scanning.
 *
 * Shows a label, percentage, and animated track bar.
 * Hidden when `progress.visible` is false.
 */

import type { ScanProgressState } from "../types";

interface ScanProgressProps {
  /** Current progress state */
  progress: ScanProgressState;
}

export const ScanProgress = ({ progress }: ScanProgressProps) => {
  if (!progress.visible) return null;

  return (
    <div className="scan-progress" aria-label={progress.label}>
      <div className="scan-progress-meta">
        <span>{progress.label}</span>
        <span>{progress.value}%</span>
      </div>
      <div className="scan-progress-track">
        <div style={{ width: `${progress.value}%` }} />
      </div>
    </div>
  );
};
