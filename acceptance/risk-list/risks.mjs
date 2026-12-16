// Helper for the checks of risk-list: a list of three items, and a sprint whose work changes data/users.json and adds process.env.PORT.
import { fail, lockSprint } from "./repo.mjs";

export const LIST = `# Risks

- K1 | data/**/*.json | Does an old data file still load? | from: #12, #30
- K2 | /process\\.env\\.[A-Z_]+/ | Is the new variable in the README and with a default? | from: #7, #19
- K3 | docs/*.md | Do the docs examples still run? | from: #3, #4
`;

/** A repository on onus/<name> with acceptance/RISKS.md on main, a locked sprint, the plan commit and the work. */
export function sprintWithWork(r, name, { list = LIST } = {}) {
  r.git(["checkout", "-q", "main"]);
  r.put("acceptance/RISKS.md", list);
  r.commit("risks");
  r.git(["checkout", "-q", "-b", `onus/${name}`]);
  lockSprint(r, name);
  r.commit(`plan: ${name}`);
  r.put("app.txt", "hello world\n");
  r.put("data/users.json", '{"users":[]}\n');
  r.put("server.js", "const port = process.env.PORT ?? 3000;\n");
  r.commit("work");
}
export { fail };
