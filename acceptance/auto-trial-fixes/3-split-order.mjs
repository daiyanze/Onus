// The split skill: the exact order checks, lock --confirm, the person confirms, --confirmed, plan commit, push; a wrong lock before the push is redone with --redo, not by a history rewrite, and a pushed plan commit is never force-pushed.
import { flat, need } from "./skill.mjs";

const FILE = "skills/split/SKILL.md", text = flat(FILE);
const arrow = "\\s*(→|->)\\s*";
need(FILE, text, "the order checks -> lock --confirm -> the person confirms -> --confirmed -> plan commit -> push",
  new RegExp(`checks.{0,40}${arrow}.{0,60}--confirm.{0,40}${arrow}.{0,60}confirms.{0,40}${arrow}.{0,60}--confirmed.{0,40}${arrow}.{0,30}plan commit.{0,20}${arrow}.{0,20}push`, "i"));
need(FILE, text, "to use --redo, not a history rewrite, for a wrong lock before the push", /--redo[^.]*(do not|never) rewrite[^.]*history/i);
need(FILE, text, "never to force-push a pushed plan commit", /never force-push[^.]*plan commit|plan commit[^.]*never force-push/i);
console.log("The split skill gives the order checks, lock, confirm, --confirmed, plan commit, push; it uses --redo and never force-pushes.");
