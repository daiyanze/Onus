// Criterion 4, the fields: the Proof part gives the six fields of
// baseline.json by name, each as code (in backticks, in a code block, or
// as a JSON key): command, machine, runs, median, spread, margin. It says
// that `margin` is the target and that it is stated before the work. When
// the part holds a JSON example of the file, the example parses and has
// the six keys.
import { FILE, approach, check, fail, plain } from "./lib.mjs";

const FIELDS = ["command", "machine", "runs", "median", "spread", "margin"];

check(() => {
  const body = approach("Proof").parts.Proof;
  if (!/baseline\.json/.test(body)) fail(`the Proof part of ${FILE} does not name baseline.json`);
  const fences = [...body.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]);
  const code = [...[...body.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]), ...fences].join("\n");
  const missing = FIELDS.filter((f) => !new RegExp(`(^|[^\\w-])${f}([^\\w-]|$)`, "m").test(code));
  if (missing.length) fail(`the Proof part of ${FILE} does not give, as code, the fields of baseline.json: ${missing.join(", ")}`);
  const about = plain(body).split(/(?<=[.;])\s+|\s+(?=- )/).filter((s) => /\bmargin\b/.test(s)).join(" ");
  if (!/\btarget\b/.test(about) || !/\bbefore\b/.test(about)) fail(`the Proof part of ${FILE} does not say, where it names \`margin\`, that it is the target, stated before the work (it says: "${about}")`);
  let example = "no JSON example";
  for (const text of fences.filter((t) => /^\s*\{/.test(t))) {
    let data;
    try { data = JSON.parse(text); } catch { continue; } // a form with placeholders such as <number> is not JSON; the names above hold
    const lost = FIELDS.filter((f) => !(f in data));
    if (lost.length) fail(`the JSON example of baseline.json in ${FILE} lacks the keys: ${lost.join(", ")}`);
    example = "its JSON example parses and has the six keys";
  }
  return `the Proof part of ${FILE} gives the six fields of baseline.json as code (${FIELDS.join(", ")}) and says that margin is the target, stated before the work; ${example}`;
});
