/**
 * Collect visual sources (images, canvases, SVGs, background images)
 * from the active tab for QR code scanning.
 *
 * This module injects a content script via `browser.scripting.executeScript`
 * to enumerate visual elements on the page.
 */

import { MAX_PAGE_VISUALS } from "../constants";
import { executeScript, queryActiveTab } from "./browserApi";

/**
 * Content-script function injected into the active tab.
 *
 * Collects data URLs and HTTP(S) URLs from canvases, SVGs, images,
 * and CSS background images. Each source is tagged with a priority so
 * that high-value sources (canvases, SVGs) are scanned first.
 *
 * NOTE: This function runs in the page context and MUST be self-contained.
 * It cannot reference any imports from the extension.
 */
const collectPageVisualSources = (): string[] => {
  const MAX_SOURCES = 200;
  const sources: Array<{ priority: number; value: string }> = [];
  const seen = new Set<string>();

  /** Add a raw source value if it hasn't been seen yet. */
  const addSource = (value: string, priority = 1): void => {
    if (!value || sources.length >= MAX_SOURCES || seen.has(value)) return;
    seen.add(value);
    sources.push({ priority, value });
  };

  /** Resolve a potentially relative URL and add it. */
  const addUrl = (value: string | undefined | null, priority = 1): void => {
    if (!value) return;
    try {
      addSource(new URL(value, document.baseURI).href, priority);
    } catch {
      /* Ignore invalid page-provided URLs. */
    }
  };

  /* Canvas elements — highest priority (priority 0) */
  document.querySelectorAll("canvas").forEach((element) => {
    if (!element.width || !element.height) return;
    try {
      addSource(element.toDataURL("image/png"), 0);
    } catch {
      /* Cross-origin canvas content can be tainted. */
    }
  });

  /* SVG elements — high priority (priority 0) */
  document.querySelectorAll("svg").forEach((element) => {
    try {
      const svg = new XMLSerializer().serializeToString(element);
      const encodedSvg = encodeURIComponent(svg)
        .replaceAll("'", "%27")
        .replaceAll('"', "%22");
      addSource(`data:image/svg+xml;charset=utf-8,${encodedSvg}`, 0);
    } catch {
      /* Ignore SVGs that cannot be serialised. */
    }
  });

  /* <img> and <source> elements — medium priority (priority 1) */
  document.querySelectorAll("img, source").forEach((element) => {
    const imgElement = element as HTMLImageElement | HTMLSourceElement;
    const srcsetEntries = imgElement.srcset
      ? imgElement.srcset.split(",").at(-1)?.trim().split(/\s+/)[0]
      : undefined;

    const currentSrc = "currentSrc" in imgElement ? imgElement.currentSrc : undefined;
    addUrl(currentSrc || imgElement.src || srcsetEntries, 1);
  });

  /* CSS background images — lowest priority (priority 2) */
  document.querySelectorAll("*").forEach((element) => {
    if (sources.length >= MAX_SOURCES) return;

    const background = getComputedStyle(element).backgroundImage;
    if (!background || background === "none") return;

    [...background.matchAll(/url\((['"]?)(.*?)\1\)/g)].forEach((match) => {
      addUrl(match[2], 2);
    });
  });

  return sources
    .sort((first, second) => first.priority - second.priority)
    .map((source) => source.value);
};

/**
 * Retrieve de-duplicated visual source URLs from the active tab.
 *
 * @returns An array of data-URL or HTTP(S)-URL strings, capped at
 *          {@link MAX_PAGE_VISUALS} entries.
 */
export const getPageVisualSources = async (): Promise<string[]> => {
  const tab = await queryActiveTab();
  if (!tab?.id) return [];

  const results = await executeScript(tab.id, collectPageVisualSources);

  const sources = results.flatMap(
    (result) => (result.result as string[] | undefined) ?? []
  );
  return [...new Set(sources)].slice(0, MAX_PAGE_VISUALS);
};
