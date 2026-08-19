import assert from "node:assert/strict";
import test from "node:test";

import { formulaVersion, updateFormula } from "../scripts/update-formula.mjs";

const checksum = "a".repeat(64);
const nextChecksum = "b".repeat(64);
const formula = `class Gitvaulty < Formula
  url "https://registry.npmjs.org/gitvaulty/-/gitvaulty-1.1.0.tgz"
  sha256 "${checksum}"
end
`;

test("reads the version pinned by the formula", () => {
  assert.equal(formulaVersion(formula), "1.1.0");
});

test("updates the npm tarball and checksum together", () => {
  const result = updateFormula(formula, {
    version: "1.2.0",
    tarball: "https://registry.npmjs.org/gitvaulty/-/gitvaulty-1.2.0.tgz",
    sha256: nextChecksum,
  });

  assert.equal(result.changed, true);
  assert.equal(result.previousVersion, "1.1.0");
  assert.match(result.formula, /gitvaulty-1\.2\.0\.tgz/);
  assert.match(result.formula, new RegExp(nextChecksum));
});

test("returns an unchanged formula when the release is already current", () => {
  const result = updateFormula(formula, {
    version: "1.1.0",
    tarball: "https://registry.npmjs.org/gitvaulty/-/gitvaulty-1.1.0.tgz",
    sha256: checksum,
  });

  assert.equal(result.changed, false);
  assert.equal(result.formula, formula);
});

test("rejects a changed checksum for an existing version", () => {
  assert.throws(
    () => updateFormula(formula, {
      version: "1.1.0",
      tarball: "https://registry.npmjs.org/gitvaulty/-/gitvaulty-1.1.0.tgz",
      sha256: nextChecksum,
    }),
    /checksum changed/i,
  );
});

test("rejects malformed formula content", () => {
  assert.throws(
    () => updateFormula("class Gitvaulty < Formula\nend\n", {
      version: "1.2.0",
      tarball: "https://registry.npmjs.org/gitvaulty/-/gitvaulty-1.2.0.tgz",
      sha256: nextChecksum,
    }),
    /pinned npm tarball/i,
  );
});
