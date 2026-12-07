// level: structure
// Criterion 5, in README.md and README.zh-CN.md. A short table of features: a pipe table of 10 body rows at most
// in which each body row names, in a code span, the command that gives the feature (`onus <command>` or
// `onus.mjs <command>`). The rows together name `onus lock`, `onus verify`, `onus run`, `onus ci`, `onus probe`,
// `onus status` and `onus examine`, and one row is the levels (it has "level", 级别 / 层级 / 等级, or the three
// levels surface, test and structure). Each command that the table names is one that scripts/onus.mjs takes.
import { FILES, commands, fail, ok, read, tables } from "./lib.mjs";

const WANT = ["lock", "verify", "run", "ci", "probe", "status", "examine"];
const real = commands();
const absent = WANT.filter((c) => !real.has(c));
if (absent.length) { console.error(`fixture error: scripts/onus.mjs does not take ${absent.join(", ")}`); process.exit(2); }

const rowCommands = (row) => {
  const out = [];
  for (const m of row.join(" | ").matchAll(/`([^`\n]+)`/g)) {
    const c = m[1].match(/^(?:node\s+scripts\/)?onus(?:\.mjs)?\s+([a-z][\w-]*)/);
    if (c) out.push(c[1]);
  }
  return out;
};
const isLevels = (row) => { const t = row.join(" "); return /\blevels?\b|级别|层级|等级/i.test(t) || (/\bsurface\b/.test(t) && /\btest\b/.test(t) && /\bstructure\b/.test(t)); };

const problems = [];
const seen = [];
for (const file of FILES) {
  const ts = tables(read(file));
  const scored = ts.map((t) => {
    const named = new Set(t.rows.flatMap(rowCommands));
    const missing = WANT.filter((c) => !named.has(c));
    const bare = t.rows.filter((r) => !rowCommands(r).length);
    const unknown = [...named].filter((c) => !real.has(c));
    const levels = t.rows.some((r) => isLevels(r) && rowCommands(r).length);
    return { t, missing, bare, unknown, levels, score: WANT.length - missing.length + (levels ? 1 : 0) };
  }).sort((a, b) => b.score - a.score);
  const good = scored.find((s) => s.t.rows.length <= 10 && !s.missing.length && !s.bare.length && !s.unknown.length && s.levels);
  if (good) { seen.push(`${file} (line ${good.t.start + 1}, ${good.t.rows.length} rows)`); continue; }
  const best = scored[0];
  if (!best) { problems.push(`${file}: no table`); continue; }
  const why = [];
  if (best.t.rows.length > 10) why.push(`${best.t.rows.length} rows, 10 at most`);
  if (best.missing.length) why.push(`no row names ${best.missing.map((c) => `\`onus ${c}\``).join(", ")}`);
  if (!best.levels) why.push("no row for the levels with its command");
  if (best.bare.length) why.push(`${best.bare.length} row${best.bare.length > 1 ? "s" : ""} with no \`onus <command>\``);
  if (best.unknown.length) why.push(`it names ${best.unknown.map((c) => `\`onus ${c}\``).join(", ")}, which scripts/onus.mjs does not take`);
  problems.push(`${file}: no short table of features; the nearest (line ${best.t.start + 1}): ${why.join("; ")}`);
}
if (problems.length) fail(problems.join("; "));
ok(`each README has a table of features of 10 rows at most, each row with its command, naming ${WANT.map((c) => `onus ${c}`).join(", ")} and the levels: ${seen.join(", ")}`);
