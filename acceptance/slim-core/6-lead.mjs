// level: structure
// skills/lead/SKILL.md keeps the two roles (the author is a subagent; the lead is the writer) and points at no
// approach or workflow file; writer.md names no approach, no workflow file and no `onus brief`.
import { fail, read } from "./lib.mjs";
const flat = (f) => (read(f) ?? fail(`${f} is missing`)).replace(/\s+/g, " ");
const lead = flat("skills/lead/SKILL.md"), writer = flat("skills/lead/writer.md");
if (!/the author is a subagent/.test(lead)) fail("skills/lead/SKILL.md does not keep the author as a subagent");
if (!/You are the writer/.test(lead)) fail("skills/lead/SKILL.md does not tell the lead that it is the writer");
for (const [f, t] of [["skills/lead/SKILL.md", lead], ["skills/lead/writer.md", writer]]) {
  const m = /approach|workflows\/|\.onus\/|the workflow file|onus brief|onus workflow/i.exec(t);
  if (m) fail(`${f} still names "${m[0]}"`);
}
console.log("skills/lead/SKILL.md keeps the author subagent and the lead as the writer; it and writer.md name no approach, workflow file or onus brief.");
