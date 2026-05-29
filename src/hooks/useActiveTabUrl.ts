/**
 * Hook to retrieve the URL of the currently active browser tab.
 *
 * Fetches the URL once on mount and exposes a manual refresh function.
 */

import { useCallback, useEffect, useState } from "react";
import { queryActiveTab } from "../services/browserApi";
import { sanitizeText } from "../utils/text";

interface ActiveTabUrlResult {
  /** Sanitised URL of the active tab */
  activeTabUrl: string;
  /** Manually re-fetch the active tab URL */
  refreshActiveTabUrl: () => Promise<void>;
}

export const useActiveTabUrl = (): ActiveTabUrlResult => {
  const [activeTabUrl, setActiveTabUrl] = useState("");

  const refreshActiveTabUrl = useCallback(async () => {
    const tab = await queryActiveTab();
    setActiveTabUrl(sanitizeText(tab?.url ?? ""));
  }, []);

  useEffect(() => {
    void refreshActiveTabUrl();
  }, [refreshActiveTabUrl]);

  return { activeTabUrl, refreshActiveTabUrl };
};
