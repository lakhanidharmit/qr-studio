/**
 * Generate Tab — QR code generation view.
 *
 * Lets the user generate a QR code from either the active tab URL
 * or custom text. Provides download-as-PNG and copy-to-clipboard actions.
 */

import { useCallback, useRef, useState } from "react";
import { Check, Clipboard, Download, FileText, Link } from "lucide-react";
import { COPY_FEEDBACK_DURATION_MS, QR_SIZE, SourceMode } from "../constants";
import type { ModeSwitchOption } from "../types";
import { ModeSwitch } from "../components/ModeSwitch";
import { PlaceholderPanel } from "../components/PlaceholderPanel";
import { useQrCanvas } from "../hooks/useQrCanvas";
import { sanitizeText } from "../utils/text";

/** Source mode options for the mode switch. */
const SOURCE_OPTIONS: ModeSwitchOption<SourceMode>[] = [
  { label: "Page", value: SourceMode.Page, icon: Link },
  { label: "Text", value: SourceMode.Custom, icon: FileText },
];

interface GenerateTabProps {
  /** URL of the currently active tab */
  activeTabUrl: string;
  /** Current source mode selection */
  sourceMode: SourceMode;
  /** Callback when the user changes the source mode */
  onSourceModeChange: (mode: SourceMode) => void;
  /** Current custom text input value */
  customValue: string;
  /** Callback when the user edits the custom text */
  onCustomValueChange: (value: string) => void;
}

export const GenerateTab = ({
  activeTabUrl,
  sourceMode,
  onSourceModeChange,
  customValue,
  onCustomValueChange,
}: GenerateTabProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCopied, setIsCopied] = useState(false);

  const rawSourceValue = sourceMode === SourceMode.Page ? activeTabUrl : customValue;
  const sourceValue = sanitizeText(rawSourceValue);
  const canExport = sourceValue.length > 0;

  useQrCanvas(canvasRef, sourceValue);

  /** Download the QR code canvas as a PNG file. */
  const downloadPng = useCallback(() => {
    if (!canExport || !canvasRef.current) return;

    const anchor = document.createElement("a");
    anchor.download = "qr-code.png";
    anchor.href = canvasRef.current.toDataURL("image/png");
    anchor.click();
  }, [canExport]);

  /** Copy the QR code canvas to the system clipboard as a PNG. */
  const copyPng = useCallback(async () => {
    if (!canExport || !canvasRef.current) return;
    if (typeof ClipboardItem === "undefined") return;

    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvasRef.current?.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("Canvas export failed"));
        }, "image/png");
      });

      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), COPY_FEEDBACK_DURATION_MS);
    } catch {
      setIsCopied(false);
    }
  }, [canExport]);

  return (
    <>
      <ModeSwitch
        className="mode-switch"
        label="QR source"
        options={SOURCE_OPTIONS}
        value={sourceMode}
        onChange={onSourceModeChange}
      />

      {sourceMode === SourceMode.Custom ? (
        <div className="source-row">
          <input
            value={customValue}
            onChange={(event) => onCustomValueChange(event.target.value)}
            placeholder="Paste text or a URL"
            spellCheck="false"
          />
        </div>
      ) : (
        <div className="source-row">
          <span title={activeTabUrl}>{activeTabUrl || "No page URL detected"}</span>
        </div>
      )}

      <div className="qr-stage" aria-live="polite">
        <canvas
          className={`qr-canvas ${canExport ? "" : "is-empty"}`}
          ref={canvasRef}
          width={QR_SIZE}
          height={QR_SIZE}
          aria-label={`QR code for ${sourceValue || "empty content"}`}
        />
        {!canExport ? (
          <PlaceholderPanel
            title="Ready to generate"
            description="Use this page or enter text."
          />
        ) : null}
      </div>

      <div className="actions">
        <button
          className="primary-action"
          type="button"
          onClick={downloadPng}
          disabled={!canExport}
        >
          <Download size={18} />
          Download
        </button>
        <button
          className="secondary-action"
          type="button"
          onClick={() => void copyPng()}
          disabled={!canExport}
        >
          {isCopied ? <Check size={18} /> : <Clipboard size={18} />}
          {isCopied ? "Copied" : "Copy"}
        </button>
      </div>
    </>
  );
};
