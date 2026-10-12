import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, writeFile, rm, chmod } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/update.yml", import.meta.url), "utf8");

test("accepts only exact release dispatches with a unique run name", () => {
  assert.doesNotMatch(workflow, /^\s+schedule:/m);
  assert.match(workflow, /^run-name: Update GitVaulty \$\{\{ inputs\.version \}\} \(request \$\{\{ inputs\.request_id \}\}\)$/m);
  assert.match(workflow, /^\s+version:\n\s+description: GitVaulty npm version\n\s+required: true\n\s+type: string$/m);
  assert.match(workflow, /^\s+request_id:\n\s+description: Unique release request identifier\n\s+required: true\n\s+type: string$/m);
  assert.match(workflow, /node scripts\/update-formula\.mjs --version "\$\{\{ inputs\.version \}\}"/);
});

test("installs from an isolated copy of the generated tap", () => {
  assert.match(workflow, /validation_tap="\$RUNNER_TEMP\/homebrew-tap"/);
  assert.match(workflow, /git clone --no-hardlinks "\$GITHUB_WORKSPACE" "\$validation_tap"/);

  assert.match(workflow, /brew tap --custom-remote divB0\/gitvaulty-validation "\$validation_tap"/);
  assert.match(workflow, /brew install --build-from-source divB0\/gitvaulty-validation\/gitvaulty/);
  assert.match(workflow, /brew test divB0\/gitvaulty-validation\/gitvaulty/);
  assert.doesNotMatch(workflow, /brew tap --custom-remote divB0\/tap/);
  assert.doesNotMatch(workflow, /brew tap --custom-remote divB0\/tap "\$GITHUB_WORKSPACE"/);
});

test("pushes from the untouched authenticated checkout without relying on an upstream", () => {
  assert.match(workflow, /GH_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(workflow, /gh auth setup-git/);
  assert.match(workflow, /git push origin HEAD:main/);
  assert.doesNotMatch(workflow, /^\s+git push\s*$/m);
  assert.doesNotMatch(workflow, /git remote set-url origin/);
  assert.ok(
    workflow.indexOf("gh auth setup-git") < workflow.indexOf("git push origin HEAD:main"),
    "Git authentication must be configured before pushing",
  );
});


test("installs the generated formula after Homebrew clones the validation tap", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "gitvaulty-validation-tap-"));
  try {
    const source = path.join(root, "source");
    const runner = path.join(root, "runner");
    const bin = path.join(root, "bin");
    const installedTap = path.join(root, "installed-tap");
    await mkdir(path.join(source, "Formula"), { recursive: true });
    await mkdir(runner);
    await mkdir(bin);
    const formula = path.join(source, "Formula", "gitvaulty.rb");
    await writeFile(formula, "old committed formula");
    execFileSync("git", ["init", "-q"], { cwd: source });
    execFileSync("git", ["add", "Formula/gitvaulty.rb"], { cwd: source });
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], { cwd: source });
    await writeFile(formula, "new generated formula");
    const brew = path.join(bin, "brew");
    await writeFile(brew, `#!/bin/bash
set -e
case "$1" in
  tap) git clone --quiet --no-hardlinks "$4" "$TEST_BREW_TAP" ;;
  --repo) printf '%s\n' "$TEST_BREW_TAP" ;;
  *) exit 1 ;;
esac
`);
    await chmod(brew, 0o755);
    const stage = workflow.match(/          validation_tap=.*\n(?:          .*\n)*/)?.[0];
    assert.ok(stage, "validation tap staging block exists");
    execFileSync("bash", ["-e", "-c", stage], {
      cwd: source,
      env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, GITHUB_WORKSPACE: source, RUNNER_TEMP: runner, TEST_BREW_TAP: installedTap },
      stdio: "pipe",
    });
    assert.equal(await readFile(path.join(installedTap, "Formula", "gitvaulty.rb"), "utf8"), "new generated formula");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
