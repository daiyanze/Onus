// Done when: `onus-verify.yml` and `npm run plugin` take both files.
// A text check: no workflow runs here and no archive is built.
import { CORE, MORE, broken, check, fail, read } from "./lib.mjs";

const WORKFLOW = ".github/workflows/onus-verify.yml";
const bare = (token) => token.replace(/^['"]|['"]$/g, "");
const glob = (pattern) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*").replace(/\?/g, ".")}$`);
/** A path, a folder above it, or a pattern for it. */
const names = (token, file) => token === file || file.startsWith(`${token.replace(/\/+$/, "")}/`) || glob(token).test(file);

/** True when one command of the script takes the file and does not leave it out with -x. */
function takes(script, file) {
  return script.split(/&&|\|\||;/).some((part) => {
    const tokens = part.trim().split(/\s+/).map(bare);
    const cut = tokens.findIndex((t) => t === "-x" || t === "--exclude");
    const taken = cut < 0 ? tokens : tokens.slice(0, cut);
    const left = cut < 0 ? [] : tokens.slice(cut + 1);
    return taken.some((t) => names(t, file)) && !left.some((t) => names(t, file));
  });
}

check(() => {
  // Held before the work: the plugin takes the core script.
  const script = JSON.parse(read("package.json")).scripts?.plugin ?? broken("package.json has no `plugin` script");
  if (!takes(script, CORE)) broken(`the plugin script does not take ${CORE}: ${script}`);

  // Held before the work: the workflow gets the gate as a checkout of the whole repository, so each file beside onus.mjs comes too.
  const workflow = read(WORKFLOW);
  if (!workflow.includes(CORE)) broken(`${WORKFLOW} does not run ${CORE}`);
  if (!workflow.includes(MORE)) {
    const narrow = /^\s*sparse-checkout/m.test(workflow) && !/^\s*sparse-checkout:.*\n?(?:.*\n)*?.*\bscripts\/?\s*$/m.test(workflow);
    const single = workflow.split("\n").find((l) => !/^\s*#/.test(l) && /\b(cp|curl|wget|gh api|git show)\b/.test(l) && /onus\.mjs/.test(l));
    if (narrow || single) broken(`${WORKFLOW} takes ${CORE} alone${single ? ` ("${single.trim()}")` : " (a sparse checkout that does not name scripts)"}: it must bring ${MORE} too`);
    if (!/^\s*path:\s*gate\s*$/m.test(workflow)) broken(`${WORKFLOW} names no ${MORE} and has no checkout of the gate repository at gate/`);
  }

  if (!takes(script, MORE)) fail(`the plugin script of package.json does not take ${MORE} (name the file, the folder scripts, or a pattern): ${script}`);

  return `the plugin script takes ${CORE} and ${MORE}; ${WORKFLOW} brings both (${workflow.includes(MORE) ? "it names both" : "it checks out the whole gate repository"})`;
});
