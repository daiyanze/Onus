// Real surface: `onus probe s1 --blocks` on a sprint that passes. For each paragraph with lines that the sprint added,
// only those lines go. The report gives 2-free.sh and 3-keep.sh (no paragraph changes them) with the words
// "it passes whatever these files say", not 1-hello.sh (the a.txt paragraph changes it), and the count 3 of the
// paragraphs that no check depends on (2 in notes.txt, 1 in c.txt; not "old para", which has no added line, and
// nothing of notes/ or evidence/, which are not the work). If the whole c.txt paragraph went, 3-keep.sh would fail.
import { BOUND, FREE, FREE_PARAGRAPHS, blocksRepo, check, wantBlocks } from "./lib.mjs";

check(() => {
  const f = blocksRepo();
  wantBlocks(f.probe({}, "s1", "--blocks"), FREE, BOUND, FREE_PARAGRAPHS, "onus probe s1 --blocks");
  return `onus probe s1 --blocks gives ${FREE.join(", ")} as passing whatever these files say, not ${BOUND.join(", ")}, and ${FREE_PARAGRAPHS} paragraphs that no check depends on, with exit 0`;
});
