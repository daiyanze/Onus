// Criterion: README.md names each of the eight commands. A command is named
// as `onus <command>` or `onus.mjs <command>`. A text check.
import { COMMANDS, EN, fail, missingCommands, ok, read } from "./lib.mjs";

const text = read(EN);
if (!/\bonus(\.mjs)?\s+verify\b/.test(text)) {
  console.error(`fixture error: ${EN} does not name \`onus verify\`, which it names before this sprint`);
  process.exit(2);
}
const missing = missingCommands(text);
if (missing.length) fail(`${EN} does not name ${missing.map((c) => `\`onus ${c}\``).join(", ")} (write \`onus <command>\` or \`onus.mjs <command>\`)`);
ok(`${EN} names each of the ${COMMANDS.length} commands: ${COMMANDS.map((c) => `onus ${c}`).join(", ")}`);
