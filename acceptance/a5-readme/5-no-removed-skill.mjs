// Criterion: README.md names no removed skill as a thing to run: none of
// /charter, /take-case, /docket, /cross-examine, /brief, and none of these
// behind the plugin's name (/onus:charter). The bare words may be there, in
// a sentence on where the old method went; so may a file path such as
// "skills/charter", where the slash follows a name.
import { EN, fail, ok, read } from "./lib.mjs";

const REMOVED = ["charter", "take-case", "docket", "cross-examine", "brief"];
const names = REMOVED.join("|");
const command = new RegExp(`(?<![\\w./-])/(?:onus:)?(?:${names})(?![\\w-])`);
const found = [];
for (const [i, line] of read(EN).split("\n").entries()) {
  const m = line.match(command);
  if (m) found.push(`line ${i + 1}: ${m[0]}`);
}
if (found.length) fail(`${EN} names a removed skill as a thing to run, ${found.length} line${found.length > 1 ? "s" : ""}: ${found.slice(0, 6).join("; ")}${found.length > 6 ? "; ..." : ""}`);
ok(`${EN} has no ${REMOVED.map((n) => `/${n}`).join(", ")} and no /onus:<removed skill>`);
