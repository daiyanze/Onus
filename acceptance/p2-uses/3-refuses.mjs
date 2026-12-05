// Criterion 3: `onus workflow <file>` refuses an approach file with a
// `Uses` name that is not in the index, or with a named approach that has
// a `Uses` line of its own. The index is `.onus/approaches/INDEX.md` of
// the project, then the shipped `skills/onus/approaches/INDEX.md`.
//
// Project A has an index. It passes (exit 0) a name of the project's
// index, the shipped name `text-to-checks` (which the project's index
// does not hold), and both together. It refuses (exit not 0), with output
// that holds the name: a name in no index; a good name with a name in no
// index; a name that has a file in `.onus/approaches/` but no line in the
// index; a named approach with a `Uses` line of its own (that named
// approach passes when it is the one judged: one level is good).
// Project B has no index of its own: the shipped name passes, a name in
// no index is refused.
import { DIR, approach, check, fail, index, passes, project, refused, today } from "./lib.mjs";

const has = (name) => new RegExp(`(^|[^\\w-])${name}([^\\w-]|$)`);

check(() => {
  today();
  const tops = {
    local: "leaf", shipped: "text-to-checks", both: "leaf, text-to-checks",
    unknown: "ghost", mixed: "leaf, phantom", unlisted: "hidden", deep: "middle",
  };
  const a = project({
    [`${DIR}/INDEX.md`]: index(["leaf", "middle", ...Object.keys(tops)]),
    [`${DIR}/leaf.md`]: approach("leaf"),
    [`${DIR}/hidden.md`]: approach("hidden"),
    [`${DIR}/middle.md`]: approach("middle", "leaf"),
    ...Object.fromEntries(Object.entries(tops).map(([n, uses]) => [`${DIR}/${n}.md`, approach(n, uses)])),
  });
  passes(a, `${DIR}/local.md`, "`Uses: leaf`, a name in the project's index");
  passes(a, `${DIR}/shipped.md`, "`Uses: text-to-checks`, a name in the shipped index only");
  passes(a, `${DIR}/both.md`, "`Uses: leaf, text-to-checks`, one name from each index");
  passes(a, `${DIR}/middle.md`, "`Uses: leaf`, where leaf has no Uses line (one level)");
  const said = [
    refused(a, `${DIR}/unknown.md`, "`Uses: ghost`, a name in no index", has("ghost"), "the name ghost"),
    refused(a, `${DIR}/mixed.md`, "`Uses: leaf, phantom`, the second name in no index", has("phantom"), "the name phantom"),
    refused(a, `${DIR}/unlisted.md`, "`Uses: hidden`, a name with a file in .onus/approaches/ but no line in the index", has("hidden"), "the name hidden"),
  ];
  const deep = refused(a, `${DIR}/deep.md`, "`Uses: middle`, where middle.md has a Uses line of its own", has("middle"), "the name middle");
  // The fault of a second level is not the fault of a name that is in no index.
  const shape = (t, name) => t.split(name).join("<name>");
  if (shape(deep, "middle") === shape(said[0], "ghost")) fail(`a name in no index and a named approach with its own Uses line give the same output, so it does not name the fault: "${deep}"`);

  const b = project({ [`${DIR}/top.md`]: approach("top", "text-to-checks"), [`${DIR}/lost.md`]: approach("lost", "ghost") });
  passes(b, `${DIR}/top.md`, "a project with no index of its own, `Uses: text-to-checks`");
  refused(b, `${DIR}/lost.md`, "a project with no index of its own, `Uses: ghost`", has("ghost"), "the name ghost");
  return "onus workflow passes a Uses name of the project's index, of the shipped index, and both (exit 0), and refuses, with output that holds the name, a name in no index (alone, second of two, with a file but no index line, and in a project with no index) and a named approach with a Uses line of its own";
});
