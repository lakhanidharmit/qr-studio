/**
 * Root application component.
 *
 * Renders the extension popup shell with a Generate/Scan mode switch
 * and delegates to the appropriate tab component.
 */

import { useState } from "react";
import { RootView, SourceMode } from "./constants";
import type { ModeSwitchOption } from "./types";
import { ModeSwitch } from "./components/ModeSwitch";
import { useActiveTabUrl } from "./hooks/useActiveTabUrl";
import { GenerateTab } from "./tabs/GenerateTab";
import { ScanTab } from "./tabs/ScanTab";

/** Top-level view options for the mode switch. */
const ROOT_OPTIONS: ModeSwitchOption<RootView>[] = [
  { label: "Generate", value: RootView.Generate },
  { label: "Scan", value: RootView.Scan },
];

export const App = () => {
  const [view, setView] = useState<RootView>(RootView.Generate);
  const [sourceMode, setSourceMode] = useState<SourceMode>(SourceMode.Page);
  const [customValue, setCustomValue] = useState("");
  const { activeTabUrl } = useActiveTabUrl();

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="QR Studio">
        <header className="topbar">
          <p className="eyebrow">QR Studio</p>
        </header>

        <ModeSwitch
          className="view-switch"
          label="QR mode"
          options={ROOT_OPTIONS}
          value={view}
          onChange={setView}
        />

        {view === RootView.Generate ? (
          <GenerateTab
            activeTabUrl={activeTabUrl}
            sourceMode={sourceMode}
            onSourceModeChange={setSourceMode}
            customValue={customValue}
            onCustomValueChange={setCustomValue}
          />
        ) : (
          <ScanTab isActive />
        )}
      </section>
    </main>
  );
};
