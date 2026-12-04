#!/usr/bin/env node
/**
 * The Missing Deadline Excuse-Off — make.fun entry.
 *
 * Writes a single excuse sentence to entry.txt in the output directory.
 * Pure Node standard library: no network, no clock, no randomness, so the
 * output is byte-identical on every run.
 */
import {
  existsSync,
  mkdirSync,
  writeFileSync,
  chmodSync,
  readFileSync,
} from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// The entry line. It is the whole submission: one sentence, 26 words,
// 154 characters — inside the gate (1-200 characters, at most 30 words).
const ENTRY =
  "I spent the sprint trapped in a doom loop refactoring a function that already worked, then blamed the linter for gaslighting me into missing the deadline.";

// Where the entry goes. The grading harness sets MAKEFUN_OUTPUT_DIR; a
// local run without it falls back to a shared /output when one exists,
// and otherwise to an out/ directory next to this script.
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.length > 0) {
    return fromEnv;
  }
  if (existsSync("/output")) {
    return "/output";
  }
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  return join(scriptDir, "out");
}

function main(): void {
  const line = ENTRY.trim();
  if (line.length < 1 || line.length > 200) {
    throw new Error(`entry must be 1-200 characters, got ${line.length}`);
  }
  const words = line.split(/\s+/).filter((w) => w.length > 0);
  if (words.length > 30) {
    throw new Error(`entry must be at most 30 words, got ${words.length}`);
  }
  if (!line.endsWith(".") || line.includes("\n")) {
    throw new Error("entry must be a single sentence ending with a full stop");
  }

  const outDir = resolveOutputDir();
  // Create the directory when it is missing; never delete it or its
  // contents — in the grading sandbox it is a mount point.
  mkdirSync(outDir, { recursive: true });

  const target = join(outDir, "entry.txt");
  const payload = line + "\n";
  writeFileSync(target, payload, "utf8");
  try {
    chmodSync(target, 0o644);
  } catch {
    // chmod is best-effort (read-only filesystems may refuse it).
  }
  // Read back what landed on disk: the deliverable must be exactly the
  // validated sentence, no truncation and no extra whitespace.
  const written = readFileSync(target, "utf8");
  if (written !== payload) {
    throw new Error("verification failed: entry.txt does not match the entry");
  }
  console.log(
    `wrote ${target} (${line.length} chars, ${Buffer.byteLength(payload)} bytes, ${words.length} words)`,
  );
}

main();
