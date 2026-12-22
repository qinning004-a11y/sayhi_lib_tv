import { cpSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
execFileSync(
  process.execPath,
  [require.resolve("next/dist/bin/next"), "build", "static-site"],
  { stdio: "inherit" },
);
cpSync("public", "static-site/out", { recursive: true });
writeFileSync("static-site/out/.nojekyll", "");
