// Criterion: the plan has "## Revision 9 (owner, chat, 2026-12-06)", after
// revision 8, with a section "The lead and the writer". Folded in, as a limit
// that must stay true (it holds before the work, so it can have no check of
// its own): "Change no skill and no script": no file under skills/ or
// scripts/ differs from origin/sprint/W1 or is new.
import { PART, R9, base, changedFrom, fail, ok, plan, leadWriter } from "./lib.mjs";

const b = base();
const changed = changedFrom(b, "skills", "scripts");
if (changed.length) fail(`this PR must change no skill and no script; differs from ${b}: ${changed.join(", ")}`);

const text = plan();
const part = leadWriter();
if (text.indexOf(`## ${R9}`) < text.lastIndexOf("## Revision 8")) fail("revision 9 is not after revision 8");
if (part.split("\n").filter((l) => l.trim()).length < 5) fail(`the section "${PART}" is nearly empty`);
ok(`revision 9 is in the plan after revision 8, with the section "${PART}"; no file under skills/ or scripts/ differs from ${b}`);
