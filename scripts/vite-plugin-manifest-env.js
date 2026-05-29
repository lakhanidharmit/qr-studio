/**
 * Vite plugin: inject-manifest-env
 *
 * Injects `browser_specific_settings` into the built manifest.json
 * when the GECKO_ID environment variable is set.
 *
 * This keeps the committed `public/manifest.json` free of personal
 * identifiers (like the AMO add-on ID) so they never appear in
 * version control.
 *
 * Environment variables read from `.env`:
 *   - GECKO_ID — Firefox add-on ID (e.g. "addon@example.com")
 *   - GECKO_MIN_VERSION — Minimum Firefox version (default "109.0")
 */

import { loadEnv } from "vite";
import fs from "node:fs";
import path from "node:path";

/**
 * Create and return the inject-manifest-env Vite plugin instance.
 * Reads GECKO_ID and GECKO_MIN_VERSION from the project .env file
 * and patches the output manifest.json during the closeBundle hook.
 */
export const injectManifestEnv = () => {
  let outDir = "";
  let geckoId = "";
  let geckoMinVersion = "109.0";

  return {
    name: "inject-manifest-env",

    /** Resolve env vars once the full Vite config is available. */
    configResolved(config) {
      outDir = config.build.outDir;

      const env = loadEnv(config.mode, config.root, "");
      geckoId = env.GECKO_ID || "";
      geckoMinVersion = env.GECKO_MIN_VERSION || "109.0";
    },

    /** Patch the built manifest after all assets are written to disk. */
    closeBundle() {
      if (!geckoId) return;

      const manifestPath = path.resolve(outDir, "manifest.json");
      if (!fs.existsSync(manifestPath)) return;

      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      manifest.browser_specific_settings = {
        gecko: {
          id: geckoId,
          strict_min_version: geckoMinVersion,
        },
      };
      fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 4)}\n`);
    },
  };
};
