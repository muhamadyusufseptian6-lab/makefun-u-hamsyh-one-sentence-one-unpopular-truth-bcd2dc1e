// One Sentence, One Unpopular Truth — make.fun entry.
// Writes a single brutally honest sentence to /output/entry.txt
// (or the path given as argv[2], default ./output/entry.txt).
// Node 22, stdlib only. Deterministic: same output on every run.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const LINE =
  "I blocked 2 hours of focus time on my calendar, and my manager booked over it in 4 minutes to discuss why nobody respects focus time.";

function defaultOutPath(here) {
  // The kit grades /output/entry.txt; fall back to a local ./output
  // folder when the sandbox mount is not present (local runs).
  if (process.env.MAKEFUN_OUTPUT_DIR) {
    return join(resolve(process.env.MAKEFUN_OUTPUT_DIR), "entry.txt");
  }
  if (existsSync("/output")) return "/output/entry.txt";
  return resolve(here, "output", "entry.txt");
}

function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const outPath = process.argv[2]
    ? resolve(process.argv[2])
    : defaultOutPath(here);
  const outDir = dirname(outPath);
  // Keep the output folder itself in place; create it if missing.
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, LINE + "\n", "utf8");
}

main();
