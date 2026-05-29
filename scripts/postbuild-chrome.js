/**
 * Post-build script: Chrome manifest adaptation.
 *
 * Copies the Firefox dist output to dist-chrome and removes
 * `browser_specific_settings` from the manifest since Chrome
 * does not recognise that field.
 */

import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const projectRoot = process.cwd();
const firefoxDistDir = path.resolve(projectRoot, "dist-firefox");
const chromeDistDir = path.resolve(projectRoot, "dist-chrome");
const manifestPath = path.resolve(chromeDistDir, "manifest.json");

/** Copy Firefox dist to Chrome dist and strip gecko-specific settings. */
const buildChrome = async () => {
  await fs.rm(chromeDistDir, { recursive: true, force: true });
  await fs.cp(firefoxDistDir, chromeDistDir, { recursive: true });

  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  delete manifest.browser_specific_settings;
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log("Chrome build created at dist-chrome");
};

buildChrome().catch((error) => {
  console.error("Chrome build failed");
  console.error(error);
  process.exit(1);
});
