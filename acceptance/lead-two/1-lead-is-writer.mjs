// level: structure
// The page of the skill lead tells the lead to do the work itself with writer.md,
// and to start a writer subagent only when the person asks or in a sprint of more
// than one request. It does not tell the lead to start a writer subagent for each request.
import { fail, flat } from "./lib.mjs";
const t = flat("skills/lead/SKILL.md");
if (/Start a subagent with `writer\.md` beside this file as its brief/.test(t)) fail("skills/lead/SKILL.md tells the lead to start a writer subagent for each request");
if (!/You are the writer/.test(t)) fail("skills/lead/SKILL.md does not tell the lead that it is the writer");
if (!/writer subagent only when the person asks for one, or in a sprint of more than one request/.test(t)) fail("skills/lead/SKILL.md does not say when a writer subagent starts: only when the person asks for one, or in a sprint of more than one request");
if (!/the author is a subagent/.test(t)) fail("skills/lead/SKILL.md does not keep the author as a subagent");
console.log("The skill lead tells the lead to do the work itself; the author stays a subagent; a writer subagent is for the person's ask or a sprint.");
