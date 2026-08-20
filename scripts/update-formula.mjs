#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const registryOrigin = "https://registry.npmjs.org";
const tarballPattern = /^  url "(https:\/\/registry\.npmjs\.org\/gitvaulty\/-\/gitvaulty-([^"/]+)\.tgz)"$/m;
const checksumPattern = /^  sha256 "([a-f0-9]{64})"$/m;

export function formulaVersion(formula) {
  const match = formula.match(tarballPattern);
  if (!match) throw new Error("Formula does not contain the pinned npm tarball URL.");
  return match[2];
}

export function updateFormula(formula, release) {
  const tarballMatch = formula.match(tarballPattern);
  if (!tarballMatch) throw new Error("Formula does not contain the pinned npm tarball URL.");

  const checksumMatch = formula.match(checksumPattern);
  if (!checksumMatch) throw new Error("Formula does not contain one SHA-256 checksum.");

  validateRelease(release);
  const previousVersion = tarballMatch[2];
  const previousTarball = tarballMatch[1];
  const previousChecksum = checksumMatch[1];

  if (previousVersion === release.version) {
    if (previousTarball !== release.tarball || previousChecksum !== release.sha256) {
      throw new Error(`Published data or checksum changed for existing version ${release.version}.`);
    }
    return { changed: false, formula, previousVersion };
  }

  const updated = formula
    .replace(tarballPattern, `  url "${release.tarball}"`)
    .replace(checksumPattern, `  sha256 "${release.sha256}"`);

  return { changed: true, formula: updated, previousVersion };
}

function validateRelease(release) {
  if (!/^\d+\.\d+\.\d+$/.test(release.version)) {
    throw new Error(`Unsupported npm version: ${release.version}`);
  }
  if (!/^[a-f0-9]{64}$/.test(release.sha256)) {
    throw new Error("Release checksum must be a lowercase SHA-256 digest.");
  }

  const expected = new URL(`/gitvaulty/-/gitvaulty-${release.version}.tgz`, registryOrigin).href;
  if (release.tarball !== expected) {
    throw new Error(`Unexpected npm tarball URL: ${release.tarball}`);
  }
}

export async function releaseForVersion(version, fetchImpl = fetch) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`Unsupported npm version: ${version}`);
  }

  const response = await fetchImpl(`${registryOrigin}/gitvaulty/${version}`, {
    headers: { accept: "application/json" },
  });
  if (!response.ok) throw new Error(`npm metadata request failed with HTTP ${response.status}.`);

  const metadata = await response.json();
  const tarball = metadata?.dist?.tarball;
  if (metadata?.version !== version || typeof tarball !== "string") {
    throw new Error("npm metadata did not contain a version and tarball URL.");
  }

  const expectedTarball = new URL(`/gitvaulty/-/gitvaulty-${version}.tgz`, registryOrigin).href;
  if (tarball !== expectedTarball) {
    throw new Error(`Unexpected npm tarball URL: ${tarball}`);
  }

  const archive = await fetchImpl(tarball);
  if (!archive.ok) throw new Error(`npm tarball request failed with HTTP ${archive.status}.`);
  const bytes = Buffer.from(await archive.arrayBuffer());
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  return { version, tarball, sha256 };
}

function commandArguments(argv) {
  const versionIndex = argv.indexOf("--version");
  const version = versionIndex === -1 ? undefined : argv[versionIndex + 1];
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error("Usage: update-formula.mjs --version X.Y.Z [formula-path]");
  }

  const positional = argv.filter((argument, index) => (
    index !== versionIndex && index !== versionIndex + 1
  ));
  if (positional.length > 1 || positional.some((argument) => argument.startsWith("--"))) {
    throw new Error("Usage: update-formula.mjs --version X.Y.Z [formula-path]");
  }

  return { version, formulaPath: positional[0] };
}

async function main() {
  const args = commandArguments(process.argv.slice(2));
  const formulaPath = path.resolve(args.formulaPath ?? "Formula/gitvaulty.rb");
  const formula = await readFile(formulaPath, "utf8");
  const release = await releaseForVersion(args.version);
  const result = updateFormula(formula, release);

  if (!result.changed) {
    process.stdout.write(`GitVaulty ${release.version} is already current.\n`);
    return;
  }

  await writeFile(formulaPath, result.formula);
  process.stdout.write(`Updated GitVaulty ${result.previousVersion} to ${release.version}.\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  });
}
