// The onus skill: only a pair of requirements that the request does not decide and that the work cannot meet can be a conflict.
import { fail, skill } from "./skill.mjs";

const t = skill("onus");
if (!/only a pair that the request does not decide and (?:that )?the work cannot meet can be a conflict/i.test(t)) fail("the onus skill does not say: only a pair that the request does not decide and the work cannot meet can be a conflict");
console.log("The onus skill calls a pair a conflict only when the request does not decide it and the work cannot meet it.");
