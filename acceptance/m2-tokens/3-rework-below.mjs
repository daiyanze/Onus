// level: surface
// The rework is a line below the table, with no share: no row of the table names the rework, and a line
// below it names the rework with its 5200 weighted tokens (the calls after the first failed fix) and no "%".
import { WANT, fail, numbers, run } from "./lib.mjs";

const { table, below } = run();
const inTable = table.find((r) => /rework/i.test(r[0]));
if (inTable) fail(`the rework is still a row of the table: | ${inTable.join(" | ")} |`);
const line = below.find((l) => /rework/i.test(l));
if (!line) fail("no line below the table names the rework");
if (!numbers(line).includes(WANT.rework)) fail(`the rework line does not give ${WANT.rework} tokens: "${line.trim()}"`);
if (/%/.test(line)) fail(`the rework line has a share: "${line.trim()}"`);
console.log(`onus tokens: the rework is a line below the table, ${WANT.rework} tokens, no share: "${line.trim()}"`);
