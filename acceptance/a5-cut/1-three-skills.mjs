// skills/ has exactly the folders onus, spec and petition.
import { dirs, fail, fixture, pass, KEEP } from "./lib.mjs";

const have = dirs("skills");
if (!have) fixture("skills/ is missing (run the check from the root of the repository)");
const want = [...KEEP].sort();
const gone = want.filter((n) => !have.includes(n));
if (gone.length) fail(`skills/ lost ${gone.join(", ")}: the three kept skills must stay`);
const extra = have.filter((n) => !want.includes(n));
if (extra.length) fail(`skills/ still has other folders: ${extra.join(", ")}`);
pass(`skills/ has exactly ${have.join(", ")}`);
