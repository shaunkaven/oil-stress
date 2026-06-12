import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const forbiddenDomains = [
  "api.eia.gov",
  "eia.gov/dnav",
  "ir.eia.gov",
  "api.stlouisfed.org",
  "cmegroup.com",
  "theice.com",
  "portwatch.imf.org",
  "iea.org",
  "energy.gov"
];

function readFiles(root) {
  if (!existsSync(root)) {
    return [];
  }
  return readdirSync(root).flatMap((entry) => {
    const path = join(root, entry);
    if (statSync(path).isDirectory()) {
      return readFiles(path);
    }
    return [readFileSync(path, "utf8")];
  });
}

test("frontend source and built bundle do not embed external provider domains", () => {
  const haystack = [...readFiles("src"), ...readFiles("dist")].join("\n");
  for (const domain of forbiddenDomains) {
    assert.equal(haystack.includes(domain), false, `${domain} must not be embedded in frontend assets`);
  }
});

