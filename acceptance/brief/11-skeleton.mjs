// `onus brief <name>` writes the skeleton .onus/<name>.brief.md with each section in order, breadth (Problem shapes, Terms,
// Neighbour fields, Blind spots) and depth (Expert method, Raw material, Evidence) included; it refuses (exit 1) when the file
// exists and is not complete, without a change; the skeleton itself is not complete for --check.
import { fail, withRepo } from "./repo.mjs";

const SECTIONS = ["Request", "Goal", "Done when", "Must not change", "Problem shapes", "Terms", "Neighbour fields", "Blind spots", "Expert method", "Raw material", "Evidence", "Choices", "Interview", "Confirmed"];
withRepo((r) => {
  const a = r.onus("brief", "export");
  if (a.code !== 0) fail(`onus brief export: exit ${a.code}\n${a.out}`);
  const text = r.get(".onus/export.brief.md") ?? fail("onus brief export wrote no .onus/export.brief.md");
  const heads = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
  if (JSON.stringify(heads) !== JSON.stringify(SECTIONS)) fail(`the sections are ${heads.join(", ")}; expected ${SECTIONS.join(", ")}`);
  r.put(".onus/export.brief.md", `${text}mine\n`);
  const b = r.onus("brief", "export");
  if (b.code !== 1 || !r.get(".onus/export.brief.md").endsWith("mine\n")) fail(`a second onus brief export: exit ${b.code}, expected 1 and no change to the file`);
  const c = r.onus("brief", "--check", ".onus/export.brief.md");
  if (c.code !== 1) fail(`--check of the skeleton: exit ${c.code}, expected 1`);
});
console.log("onus brief <name> writes the skeleton with the sections of breadth and depth, and does not overwrite a brief.");
