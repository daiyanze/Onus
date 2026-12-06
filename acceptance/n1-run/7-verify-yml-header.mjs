// The comment lines at the top of .github/workflows/onus-verify.yml (before `on:`) do not say that the gate gives
// `--base` to `onus verify`, and say what `onus ci` runs: `onus verify <sprint> --require-evidence`.
import { check, fail, read } from "./lib.mjs";

check(() => {
  const lines = read(".github/workflows/onus-verify.yml").split("\n");
  const end = lines.findIndex((l) => /^on:/.test(l));
  if (end < 0) fail("no `on:` line in .github/workflows/onus-verify.yml");
  const header = lines.slice(0, end).filter((l) => l.startsWith("#")).map((l) => l.replace(/^#\s?/, "")).join(" ").replace(/\s+/g, " ");
  if (/--base\b/.test(header)) fail(`the header still says --base: ${JSON.stringify(header.match(/[^.:]*--base[^.]*/)?.[0])}`);
  if (!header.includes("onus verify <sprint> --require-evidence")) fail("the header does not say `onus verify <sprint> --require-evidence`");
  return "the header of onus-verify.yml says onus verify <sprint> --require-evidence, with no --base";
});
