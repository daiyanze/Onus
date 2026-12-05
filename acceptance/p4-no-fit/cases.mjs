// The runs of checks 5 and 6: each gives a project with a lock that names
// the workflow triage-desk, the plan commit, and the work in a commit.
import { BAD, flowPath, honest, lockedProject, workflow } from "./lib.mjs";

const [NO_PROOF, WEAK_PROOF] = Object.values(BAD);

export const HONEST = () => honest();

export const CASES = {
  "the workflow file is not in the plan commit (it comes with the work)": () => {
    const p = lockedProject();
    p.commit("plan: s", "acceptance");
    p.work();
    return p;
  },
  "the workflow file of the plan commit has no Proof part (the work mends it)": () => {
    const p = lockedProject();
    p.put(flowPath(), NO_PROOF);
    p.commit("plan: s", "acceptance", flowPath());
    p.work({ [flowPath()]: workflow() });
    return p;
  },
  "the workflow file of the plan commit has a Proof that does not say when a check must fail (not changed later)": () => {
    const p = lockedProject();
    p.put(flowPath(), WEAK_PROOF);
    p.commit("plan: s", "acceptance", flowPath());
    p.work();
    return p;
  },
};
