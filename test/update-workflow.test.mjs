import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../.github/workflows/update.yml", import.meta.url), "utf8");

test("installs from the registered tap checkout without copying the formula onto itself", () => {
  assert.match(workflow, /brew tap --custom-remote divB0\/tap/);
  assert.match(workflow, /brew install --build-from-source divB0\/tap\/gitvaulty/);
  assert.doesNotMatch(workflow, /cp Formula\/gitvaulty\.rb/);
});

test("pushes the generated formula to main without relying on an upstream", () => {
  assert.match(workflow, /git remote set-url origin "\$GITHUB_SERVER_URL\/\$GITHUB_REPOSITORY\.git"/);
  assert.match(workflow, /git push origin HEAD:main/);
  assert.doesNotMatch(workflow, /^\s+git push\s*$/m);
  assert.ok(
    workflow.indexOf("git remote set-url origin") < workflow.indexOf("git push origin HEAD:main"),
    "the GitHub origin must be restored before pushing",
  );
});
