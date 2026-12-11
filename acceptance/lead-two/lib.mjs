// Helpers of the checks of lead-two: read a file of the repository; one flat line of its text.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
export const fail = (m) => { console.log(`not met: ${m}`); process.exit(1); };
export const flat = (f) => { if (!existsSync(join(process.cwd(), f))) fail(`${f} is missing`); return readFileSync(join(process.cwd(), f), "utf8").replace(/\s+/g, " "); };
