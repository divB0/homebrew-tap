import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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
  assert.match(workflow, /cp Formula\/gitvaulty\.rb "\$validation_tap\/Formula\/gitvaulty\.rb"/);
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
