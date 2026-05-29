/**
 * Shared type definitions for QR Studio extension.
 *
 * All interfaces, enums, and type aliases used across the application
 * are defined here for single-source-of-truth consistency.
 */

/* ------------------------------------------------------------------ */
/*  Enums                                                             */
/* ------------------------------------------------------------------ */

/** Top-level view mode for the extension popup. */
export enum RootView {
  /** QR code generation view */
  Generate = "generate",
  /** QR code scanning view */
  Scan = "scan",
}

/** Source mode for QR code generation. */
export enum SourceMode {
  /** Use the current active tab URL */
  Page = "page",
  /** Use user-entered custom text */
  Custom = "custom",
}

/** Placeholder icon variants for the empty-state panel. */
export enum PlaceholderIcon {
  Generate = "generate",
  Scan = "scan",
}

/* ------------------------------------------------------------------ */
/*  Interfaces                                                        */
/* ------------------------------------------------------------------ */

/** A single option for the mode-switch toggle component. */
export interface ModeSwitchOption<T extends string> {
  /** Display label for the option */
  label: string;
  /** Value identifier for the option */
  value: T;
  /** Optional Lucide icon component */
  icon?: React.ComponentType<{ size: number }>;
}

/** Progress state for the scan operation progress bar. */
export interface ScanProgressState {
  /** Human-readable label describing the current scan step */
  label: string;
  /** Progress percentage from 0 to 100 */
  value: number;
  /** Whether the progress bar should be visible */
  visible: boolean;
}

/** A cancellable token used to coordinate scan lifecycle. */
export interface ScanToken {
  /** Set to true when the user or system cancels the scan */
  cancelled: boolean;
}

/** Source entry collected from a page visual element (image, canvas, SVG). */
export interface PageVisualSource {
  /** Scan priority — lower values are scanned first */
  priority: number;
  /** Data URL or HTTP(S) URL of the visual source */
  value: string;
}

/** Return value from the useScanController hook. */
export interface ScanControllerState {
  /** Decoded QR code text values found so far */
  scanResults: string[];
  /** Human-readable status message for the user */
  scanMessage: string;
  /** Current progress bar state */
  scanProgress: ScanProgressState;
  /** Whether a scan has been started at least once */
  scanStarted: boolean;
  /** Whether a scan is actively running */
  isScanning: boolean;
  /** Start scanning the visible page and its visual elements */
  scanCurrentPage: () => Promise<void>;
  /** Read and scan an image from the system clipboard */
  scanClipboard: () => Promise<void>;
  /** Stop the currently running scan */
  stopScan: () => void;
}
