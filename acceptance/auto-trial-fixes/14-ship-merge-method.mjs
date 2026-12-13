// The ship skill: merge with a merge commit (merge_method=merge) unless the repository allows only another method.
import { flat, need } from "./skill.mjs";

const FILE = "skills/ship/SKILL.md", text = flat(FILE);
need(FILE, text, "a merge commit as the merge method", /merge commit/i, /merge_method=merge/);
need(FILE, text, "the exception: the repository allows only another method", /allows only (an)?other (merge )?method/i);
console.log("The ship skill merges with a merge commit unless the repository allows only another method.");
