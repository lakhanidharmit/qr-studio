/**
 * Cross-browser extension API abstraction using webextension-polyfill.
 *
 * All browser extension API calls are funnelled through this module
 * so the rest of the application is browser-agnostic.
 */

import browser from "webextension-polyfill";

/**
 * Query the currently active tab in the focused window.
 *
 * @returns The active tab, or `null` if unavailable.
 */
export const queryActiveTab = async (): Promise<browser.Tabs.Tab | null> => {
  try {
    const tabs = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    return tabs[0] ?? null;
  } catch {
    return null;
  }
};

/**
 * Capture a PNG screenshot of the visible area of the active tab.
 *
 * @returns A `data:image/png;base64,…` URL of the screenshot.
 * @throws If the browser does not support page capture.
 */
export const captureVisiblePage = async (): Promise<string> => {
  const tab = await queryActiveTab();
  const windowId = tab?.windowId;

  return browser.tabs.captureVisibleTab(windowId, {
    format: "png",
  });
};

/**
 * Open a new browser tab with the given URL.
 */
export const openTab = async (url: string): Promise<void> => {
  await browser.tabs.create({ url });
};

/**
 * Execute a function in the context of the given tab.
 *
 * @returns An array of injection results (may be empty on failure).
 */
export const executeScript = async (
  tabId: number,
  func: () => unknown
): Promise<browser.Scripting.InjectionResult[]> => {
  try {
    return await browser.scripting.executeScript({
      target: { tabId },
      func,
    });
  } catch {
    return [];
  }
};
