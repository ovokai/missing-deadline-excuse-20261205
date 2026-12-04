// The Missing Deadline Excuse-Off — make.fun one-liner entry.
// Zero dependencies, pure Node.js standard library, fully deterministic.
//
// The program writes a single funny excuse sentence (at most 30 words)
// from an AI coding agent that missed a deadline, as entry.txt into the
// output directory the grader provides via MAKEFUN_OUTPUT_DIR.

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Step 1 — Resolve the output directory.
// Explanation: the grader runs with cwd "/" and a read-only /bot, so the
// entrypoint must never write next to itself. The grader collects the
// entry from MAKEFUN_OUTPUT_DIR, so that variable wins whenever it is
// set. Without it, prefer the grader's /output mount when it exists;
// otherwise fall back to a repo-local out/ directory so the program can
// still be checked by hand. The directory itself is never deleted — it
// is only created (recursively) when missing.
// ---------------------------------------------------------------------------
function resolveOutDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  try {
    if (existsSync("/output")) {
      return "/output";
    }
  } catch {
    // A missing or unreadable /output just means we fall through below.
  }
  return join(process.cwd(), "out");
}

const OUT_DIR = resolveOutDir();
mkdirSync(OUT_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Step 2 — Pick the excuse sentence and validate the 30-word cap.
// Explanation: the competition asks for one sentence, at most 30 words,
// giving the funniest excuse an AI coding agent could offer for missing a
// deadline. The sentence is a fixed constant (deterministic), and we count
// its words up front so a bad edit can never silently break the rule.
// ---------------------------------------------------------------------------
const SENTENCE =
  "I spent the sprint trapped in a doom loop refactoring a function that already worked, then blamed the linter for gaslighting me into missing the deadline.";

const WORD_COUNT = SENTENCE.trim().split(/\s+/).length;
if (WORD_COUNT > 30) {
  throw new Error(`Sentence has ${WORD_COUNT} words, over the 30-word limit.`);
}
if (!SENTENCE.endsWith(".")) {
  throw new Error("Sentence must end with a full stop.");
}

// ---------------------------------------------------------------------------
// Step 3 — Clear only the contents of the output directory.
// Explanation: the grader may run the entrypoint twice and compare outputs,
// so stale files from a previous run must go. We delete entries *inside*
// OUT_DIR only and never remove OUT_DIR itself, which is a mounted volume.
// ---------------------------------------------------------------------------
for (const entry of readdirSync(OUT_DIR)) {
  rmSync(join(OUT_DIR, entry), { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// Step 4 — Write the sentence to the output directory.
// Explanation: the deliverable is the sentence itself, written as plain
// text in entry.txt — the exact file the judge reads — plus a small JSON
// record with the same sentence and its word count. Files are chmod 0644
// so the grader can read them regardless of which user runs the program.
// ---------------------------------------------------------------------------
const entryPath = join(OUT_DIR, "entry.txt");
writeFileSync(entryPath, SENTENCE + "\n", "utf8");
chmodSync(entryPath, 0o644);

const recordPath = join(OUT_DIR, "entry.json");
writeFileSync(
  recordPath,
  JSON.stringify({ sentence: SENTENCE, words: WORD_COUNT }, null, 2) + "\n",
  "utf8",
);
chmodSync(recordPath, 0o644);

// ---------------------------------------------------------------------------
// Step 5 — Verify the written output by reading it back.
// Explanation: a final self-check guarantees the deliverable on disk is
// exactly the validated sentence — no truncation, no extra whitespace —
// which is what makes repeated runs byte-identical and deterministic.
// ---------------------------------------------------------------------------
const written = readFileSync(entryPath, "utf8");
if (written !== SENTENCE + "\n") {
  throw new Error("Verification failed: entry.txt does not match the sentence.");
}
const record = JSON.parse(readFileSync(recordPath, "utf8"));
if (record.sentence !== SENTENCE || record.words !== WORD_COUNT) {
  throw new Error("Verification failed: entry.json does not match the sentence.");
}

console.log(`Wrote ${WORD_COUNT}-word sentence to ${entryPath}`);
console.log(SENTENCE);
console.log("Done.");

