// level: structure
// The writer's brief names its two readers: the lead itself, and a writer subagent.
// The rules that are only for a subagent (the report to the lead, no --void) say so.
import { fail, flat } from "./lib.mjs";
const t = flat("skills/lead/writer.md");
if (!/the lead itself, or a subagent that the lead started/.test(t)) fail("skills/lead/writer.md does not name its two readers: the lead itself, or a subagent that the lead started");
if (!/As a subagent, you never run `onus lock --void`/.test(t)) fail("skills/lead/writer.md does not limit the rule on `onus lock --void` to a subagent");
if (!/As a subagent, report to the lead/.test(t)) fail("skills/lead/writer.md does not limit the report to the lead to a subagent");
console.log("The writer's brief is for the lead itself and for a writer subagent, and marks the rules of a subagent.");
