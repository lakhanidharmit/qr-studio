/**
 * List of decoded QR code results.
 *
 * Each result shows the decoded text with an action button:
 * - HTTP(S) URLs get an "Open URL" button.
 * - Other text gets a "Copy Text" button.
 */

import { Check, Clipboard, ExternalLink } from "lucide-react";
import { openTab } from "../services/browserApi";
import { getSafeHttpUrl } from "../utils/text";

interface ResultListProps {
  /** Decoded QR code values to display */
  values: string[];
  /** Callback to copy a text value to the clipboard */
  onCopyText: (value: string) => void;
  /** The value that was most recently copied (shows "Copied" state) */
  copiedValue: string;
}

export const ResultList = ({ values, onCopyText, copiedValue }: ResultListProps) => {
  if (!values.length) return null;

  return (
    <div className="result-list">
      {values.map((value, index) => {
        const safeUrl = getSafeHttpUrl(value);

        return (
          <article className="result-panel" key={`${value}-${index}`}>
            <p>{value}</p>
            {safeUrl ? (
              <button
                className="result-action"
                type="button"
                onClick={() => void openTab(safeUrl)}
              >
                <ExternalLink size={16} />
                Open URL
              </button>
            ) : (
              <button
                className="result-action"
                type="button"
                onClick={() => onCopyText(value)}
              >
                {copiedValue === value ? <Check size={16} /> : <Clipboard size={16} />}
                {copiedValue === value ? "Copied" : "Copy Text"}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
};
