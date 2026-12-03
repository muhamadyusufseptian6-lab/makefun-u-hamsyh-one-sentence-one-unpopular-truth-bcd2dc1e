// TDD-lite tests for the One Sentence, One Unpopular Truth entry.
// Run: node test.mjs  (from the entry directory)
// Checks the kit gate (UTF-8, 1-200 chars, one sentence), determinism,
// exit 0, and stdlib-only imports in main.ts.
import { spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dir = dirname(fileURLToPath(import.meta.url));
const mainTs = join(dir, "main.ts");
const outDir = join(dir, "output");
const outFile = join(outDir, "entry.txt");

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) failures++;
}

// 1. main.ts exists and is stdlib-only (node: imports only).
check("main.ts exists", existsSync(mainTs));
if (existsSync(mainTs)) {
  const src = readFileSync(mainTs, "utf8");
  const imports = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
  const requires = [...src.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]);
  const all = [...imports, ...requires];
  const nonStd = all.filter((m) => !m.startsWith("node:") && !m.startsWith("./") && !m.startsWith("../"));
  check("main.ts stdlib-only", nonStd.length === 0, nonStd.join(", ") || "only node: imports");
  check("main.ts has no network import", !/https?|fetch\(|net\.|http/.test(src.replace(/\/\/.*$/gm, "")));
}

// 2. Run main.ts twice; both exit 0 and produce byte-identical output.
function runOnce() {
  mkdirSync(outDir, { recursive: true });
  const r = spawnSync(process.execPath, [mainTs, outFile], { encoding: "utf8", cwd: dir });
  return r;
}
const r1 = runOnce();
check("run 1 exit 0", r1.status === 0, r1.status === 0 ? "" : (r1.stderr || "").slice(0, 200));
const r2 = runOnce();
check("run 2 exit 0", r2.status === 0, r2.status === 0 ? "" : (r2.stderr || "").slice(0, 200));

if (existsSync(outFile)) {
  const b1 = readFileSync(outFile);
  const text = b1.toString("utf8");
  const hash = createHash("sha256").update(b1).digest("hex");
  console.log(`INFO entry.txt sha256 ${hash}`);
  console.log(`INFO entry.txt bytes ${b1.length} chars ${[...text].length}`);
  // Re-run determinism check: hash must match a fresh run.
  const r3 = runOnce();
  const b3 = readFileSync(outFile);
  const hash3 = createHash("sha256").update(b3).digest("hex");
  check("deterministic (byte-identical across runs)", hash === hash3, `${hash.slice(0, 12)} vs ${hash3.slice(0, 12)}`);
  void r3;

  // 3. Gate: 1-200 characters, not only whitespace.
  const trimmed = text.trim();
  check("1-200 characters", [...trimmed].length >= 1 && [...trimmed].length <= 200, `${[...trimmed].length} chars`);
  check("not only whitespace", trimmed.length > 0);

  // 4. One sentence only: exactly one terminal sentence-ending mark
  // (period/exclamation/question) at the very end, none mid-text.
  const body = trimmed.replace(/[.!?]+$/, "");
  check("one sentence only", !/[.!?]/.test(body), body.match(/[.!?]/)?.[0] ?? "no mid-text terminator");
  check("ends with sentence terminator", /[.!?]$/.test(trimmed));

  // 5. P1 gate: >=1 concrete scene detail (a digit) present.
  check("P1 has digit/technical detail", /\d/.test(trimmed));
  check("no newlines inside entry", !/[\r\n]/.test(trimmed));
} else {
  check("entry.txt written", false, "missing after run");
}

console.log(failures === 0 ? "ALL TESTS PASSED" : `${failures} TEST(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
