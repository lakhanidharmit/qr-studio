/**
 * Build script: create release archives.
 *
 * Produces zip files for source code, Firefox build, and Chrome build.
 * Uses PowerShell's Compress-Archive for cross-platform zip creation
 * on Windows environments.
 */

import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const projectRoot = process.cwd();
const packageJson = JSON.parse(
  await fs.readFile(path.resolve(projectRoot, "package.json"), "utf8")
);
const version = packageJson.version;
const excludeSourceItems = new Set([
  ".git",
  ".archive-source",
  "dist",
  "dist-chrome",
  "dist-firefox",
  "node_modules",
]);

/** Spawn a PowerShell process and run the given command string. */
const runPowerShell = (command) => {
  return new Promise((resolve, reject) => {
    const child = spawn("powershell", [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-Command",
      command,
    ]);

    child.stdout.on("data", (chunk) => {
      process.stdout.write(chunk);
    });

    child.stderr.on("data", (chunk) => {
      process.stderr.write(chunk);
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`PowerShell exited with code ${code}`));
    });
  });
};

/** Compress a directory into a zip archive using PowerShell. */
const zipDirectory = async (outputPath, sourcePath, archiveName) => {
  await fs.rm(outputPath, { force: true });
  const command = [
    `$source = '${sourcePath.replaceAll("'", "''")}'`,
    `$output = '${outputPath.replaceAll("'", "''")}'`,
    "Compress-Archive -Path (Join-Path $source '*') -DestinationPath $output -CompressionLevel Optimal -Force",
  ].join("; ");

  await runPowerShell(command);
  console.log(`${archiveName}: ${path.basename(outputPath)}`);
};

/** Stage source files (excluding build artifacts) and zip them. */
const zipSource = async (outputPath) => {
  const stagingDir = path.resolve(projectRoot, ".archive-source");
  await fs.rm(stagingDir, { recursive: true, force: true });
  await fs.mkdir(stagingDir);

  const items = await fs.readdir(projectRoot);
  for (const item of items) {
    if (excludeSourceItems.has(item) || item.endsWith(".zip")) continue;

    const itemPath = path.resolve(projectRoot, item);
    const targetPath = path.resolve(stagingDir, item);
    const stats = await fs.stat(itemPath);
    if (stats.isDirectory()) await fs.cp(itemPath, targetPath, { recursive: true });
    else await fs.copyFile(itemPath, targetPath);
  }

  await zipDirectory(outputPath, stagingDir, "Source");
  await fs.rm(stagingDir, { recursive: true, force: true });
};

/** Check whether a path exists and is a directory. */
const directoryExists = async (directoryPath) => {
  try {
    return (await fs.stat(directoryPath)).isDirectory();
  } catch {
    return false;
  }
};

/** Create source, Firefox, and Chrome zip archives. */
const createArchives = async () => {
  await zipSource(path.resolve(projectRoot, `qr-studio-v${version}-source.zip`));

  const firefoxDir = path.resolve(projectRoot, "dist-firefox");
  const chromeDir = path.resolve(projectRoot, "dist-chrome");

  if (await directoryExists(firefoxDir)) {
    await zipDirectory(
      path.resolve(projectRoot, `qr-studio-v${version}-firefox.zip`),
      firefoxDir,
      "Firefox"
    );
  }

  if (await directoryExists(chromeDir)) {
    await zipDirectory(
      path.resolve(projectRoot, `qr-studio-v${version}-chrome.zip`),
      chromeDir,
      "Chrome"
    );
  }
};

createArchives().catch((error) => {
  console.error("Archive creation failed");
  console.error(error);
  process.exit(1);
});
