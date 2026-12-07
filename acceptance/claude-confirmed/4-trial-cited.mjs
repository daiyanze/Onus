// Criterion: the confirmation rests on the runtime trial of docs/trial/README.md
// (2026-12-07, Claude Code 2.1.323, Onus 2742c50). A reader of each of the
// three files can find that proof: the file links to docs/trial/README.md (and
// the link resolves), or names Claude Code 2.1.323.
import { existsSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { ROOT, fail, ok, read } from "./lib.mjs";

if (!existsSync(join(ROOT, "docs/trial/README.md"))) { console.error("fixture error: docs/trial/README.md is missing"); process.exit(2); }
const files = ["README.md", "README.zh-CN.md", "docs/reference.md"];
const problems = [];
for (const f of files) {
  const text = read(f);
  const links = [...text.matchAll(/\]\(([^)\s#]*trial\/(?:README\.md)?)(?:#[^)]*)?\)/g)].map((m) => m[1]);
  const bad = links.filter((l) => !existsSync(join(ROOT, normalize(join(dirname(f), l)))));
  const good = links.length - bad.length;
  if (bad.length) problems.push(`${f} links to ${bad.join(", ")}, which does not resolve`);
  if (!good && !/2\.1\.323/.test(text)) problems.push(`${f} neither links to docs/trial/README.md nor names Claude Code 2.1.323`);
}
if (problems.length) fail(problems.join("; "));
ok(`each of ${files.join(", ")} points the reader to the runtime trial (a link to docs/trial/README.md or Claude Code 2.1.323)`);
