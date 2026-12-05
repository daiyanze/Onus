// Criterion 2: `skills/onus/SKILL.md` says that the author gets the
// `Proof` part of the approach and of each name in `Uses`, and that the
// writer opens only the one approach and copies only its `Steps`. A text
// check (see COVERAGE.md): one sentence of the skill holds both `Uses` and
// `Proof` (what the author gets), and one sentence holds `Steps` with
// "only" or "not" (what the writer copies, and no more). Which other words
// the writer of the skill chooses is not compared.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, check, fail, fixture } from "./lib.mjs";

const FILE = "skills/onus/SKILL.md";

check(() => {
  if (!existsSync(join(ROOT, FILE))) fixture(`${FILE} is missing`);
  const text = readFileSync(join(ROOT, FILE), "utf8").replace(/[`*_]/g, "").replace(/\s+/g, " ");
  if (!/\bProof\b/.test(text) || !/\bSteps\b/.test(text)) fixture(`${FILE} does not name Proof and Steps as it did before this sprint`);
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (!/\bUses\b/.test(text)) fail(`${FILE} does not name \`Uses\``);
  const author = sentences.find((s) => /\bUses\b/.test(s) && /\bProof\b/.test(s));
  if (!author) fail(`no sentence of ${FILE} holds both \`Uses\` and \`Proof\`: it does not say that the author gets the Proof of each name in Uses`);
  const writer = sentences.find((s) => /\bSteps\b/.test(s) && /\b(only|not|no)\b/i.test(s));
  if (!writer) fail(`no sentence of ${FILE} holds \`Steps\` with "only" or "not": it does not say that the writer copies only the Steps of the one approach`);
  return `${FILE} says what the author gets ("${author.trim().slice(0, 90)}...") and what the writer copies ("${writer.trim().slice(0, 90)}...")`;
});
