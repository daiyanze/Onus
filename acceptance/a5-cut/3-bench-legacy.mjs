// The bench installs the old skills from bench/legacy/skills/.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { dirs, fail, pass, read, root, OLD } from "./lib.mjs";

const method = read("bench/lib/method.mjs");
const have = dirs("bench/legacy/skills");
if (!have) fail("bench/legacy/skills/ is missing");
const lost = OLD.filter((n) => !existsSync(join(root, "bench/legacy/skills", n, "SKILL.md")));
if (lost.length) fail(`bench/legacy/skills/ lacks a skill folder (with SKILL.md) for: ${lost.join(", ")}`);
if (!/legacy["'`,\s/)]{1,6}skills/.test(method)) fail("bench/lib/method.mjs does not name bench/legacy/skills");
pass(`bench/legacy/skills/ holds ${OLD.join(", ")}, and bench/lib/method.mjs names that path`);
