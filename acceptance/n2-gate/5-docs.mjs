// Criterion 4: README.md and AGENTS.md each name `onus probe`, `--blocks`, `onus ci --setup` (the words `onus ci`
// and `--setup` in one line, or `onus ci --setup`) and the file `scripts/onus-probe.mjs`. A text check.
// "Short": AGENTS.md at most 72 lines (64 now), README.md at most 240 lines (220 now). "ASD-STE100": each sentence
// of a line that names one of these has at most 25 words (a code span counts as one word). Only a person can judge
// the rest of the style.
import { check, fail, read } from "./lib.mjs";

const LIMITS = { "README.md": 240, "AGENTS.md": 72 };

check(() => {
  for (const [file, max] of Object.entries(LIMITS)) {
    const text = read(file);
    const lines = text.trimEnd().split("\n");
    const missing = [];
    if (!/`[^`\n]*\bonus probe\b[^`\n]*`/.test(text) && !/\bonus probe\b/.test(text)) missing.push("`onus probe`");
    if (!/--blocks\b/.test(text)) missing.push("`--blocks`");
    if (!lines.some((l) => /\bonus ci\b/.test(l) && /--setup\b/.test(l))) missing.push("`onus ci --setup`");
    if (!text.includes("scripts/onus-probe.mjs")) missing.push("`scripts/onus-probe.mjs`");
    if (missing.length) fail(`${file} does not name ${missing.join(", ")}`);
    if (lines.length > max) fail(`${file} has ${lines.length} lines, more than ${max}: it does not stay short`);
    for (const line of lines.filter((l) => /\bonus probe\b|--blocks\b|--setup\b|onus-probe\.mjs/.test(l))) {
      for (const cell of line.split("|")) {
        const plain = cell.replace(/`[^`]*`/g, "CODE").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
        for (const sentence of plain.split(/(?<=[.:;!?])\s+/)) {
          const words = sentence.split(/\s+/).filter((w) => /\w/.test(w));
          if (words.length > 25) fail(`${file}: a sentence of ${words.length} words, more than 25: ${JSON.stringify(sentence.trim().slice(0, 160))}`);
        }
      }
    }
  }
  return "README.md and AGENTS.md each name onus probe, --blocks, onus ci --setup and scripts/onus-probe.mjs, stay at 240 and 72 lines at most, and each such sentence has 25 words at most";
});
