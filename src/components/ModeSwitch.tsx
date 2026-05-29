/**
 * Generic toggle switch component rendered as a tab-list.
 *
 * Accepts an array of options and highlights the currently active one.
 * Supports optional Lucide icons alongside labels.
 */

import type { ModeSwitchOption } from "../types";

interface ModeSwitchProps<T extends string> {
  /** CSS class applied to the wrapper div */
  className: string;
  /** Accessible label for the tab-list */
  label: string;
  /** Available options to display */
  options: ModeSwitchOption<T>[];
  /** Currently selected value */
  value: T;
  /** Callback fired when the user selects a different option */
  onChange: (value: T) => void;
}

export const ModeSwitch = <T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: ModeSwitchProps<T>) => (
  <div className={className} role="tablist" aria-label={label}>
    {options.map((option) => {
      const Icon = option.icon;
      const isActive = value === option.value;

      return (
        <button
          className={isActive ? "active" : ""}
          key={option.value}
          type="button"
          role="tab"
          aria-selected={isActive}
          onClick={() => onChange(option.value)}
        >
          {Icon ? <Icon size={16} /> : null}
          {option.label}
        </button>
      );
    })}
  </div>
);
