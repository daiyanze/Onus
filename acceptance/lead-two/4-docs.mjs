// level: structure
// The other pages do not say that lead always has a writer subagent, and the
// cost of 4 to 6 times is stated as the cost with the writer subagent. (It replaces 3-docs.mjs.)
import { fail, flat } from "./lib.mjs";
const onus = flat("skills/onus/SKILL.md"), readme = flat("README.md"), zh = flat("README.zh-CN.md"), ref = flat("docs/reference.md");
if (/writer subagent builds/.test(onus)) fail("skills/onus/SKILL.md says that a writer subagent builds");
if (!/the lead does the work/.test(onus)) fail("skills/onus/SKILL.md does not say that the lead does the work");
if (!/with a writer subagent/i.test(onus)) fail("skills/onus/SKILL.md does not say that the cost of 4 to 6 times was with a writer subagent");
if (/an author and a writer in separate contexts/.test(readme)) fail("README.md says that lead has an author and a writer in separate contexts");
if (!/an author in a separate context/.test(readme)) fail("README.md does not say that lead has an author in a separate context");
if (/author 和 writer 来做/.test(zh)) fail("README.zh-CN.md says that the author and the writer do lead");
if (!/`lead` 是完整的方法[^；;]*author/.test(zh)) fail("README.zh-CN.md does not name the author where it describes lead");
if (/It starts the author and the writer/.test(ref)) fail("docs/reference.md says that lead starts the author and the writer");
if (!/The lead \(the main session\) then does the work itself/.test(ref)) fail("docs/reference.md does not say that the lead then does the work itself");
console.log("skills/onus/SKILL.md, the two READMEs and docs/reference.md describe lead with one subagent, the author.");
