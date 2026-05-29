/**
 * Empty-state placeholder shown when no QR code has been generated yet.
 *
 * Displays a contextual icon, a title, and an optional description.
 */

import { QrCode, ScanLine } from "lucide-react";
import { PlaceholderIcon } from "../types";

/** Map of icon variant keys to their Lucide components. */
const ICONS: Record<PlaceholderIcon, React.ComponentType<{ size: number }>> = {
  [PlaceholderIcon.Generate]: QrCode,
  [PlaceholderIcon.Scan]: ScanLine,
};

interface PlaceholderPanelProps {
  /** Which icon variant to show */
  icon?: PlaceholderIcon;
  /** Bold heading text */
  title: string;
  /** Optional supporting copy */
  description?: string;
}

export const PlaceholderPanel = ({
  icon = PlaceholderIcon.Generate,
  title,
  description,
}: PlaceholderPanelProps) => {
  const Icon = ICONS[icon];

  return (
    <div className="placeholder-panel">
      <Icon size={42} />
      <p>{title}</p>
      {description ? <span>{description}</span> : null}
    </div>
  );
};
