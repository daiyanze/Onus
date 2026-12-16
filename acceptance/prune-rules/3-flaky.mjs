// The onus skill: a check or test that fails, then passes with no change, is not run again until it passes, not given a
// sleep and not skipped; the agent finds the cause, or voids it with --replace, or retires it with a reason.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fail } from "./repo.mjs";

const t = readFileSync(join(process.env.ONUS_ROOT ?? process.cwd(), "skills", "onus", "SKILL.md"), "utf8").replace(/\s+/g, " ");
if (!/fails?,? then passes,? with no change/i.test(t)) fail("the onus skill does not name a check or test that fails, then passes with no change");
if (!/not run it again until it passes|do not run it again until it passes/i.test(t)) fail("the onus skill does not forbid running a flaky check again until it passes");
if (!/sleep/i.test(t) || !/skip/i.test(t)) fail("the onus skill does not forbid a sleep and a skip for a flaky check");
if (!/find the cause/i.test(t) || !/--replace/.test(t) || !/RETIRED\.md/.test(t)) fail("the onus skill does not say: find the cause, or void with --replace, or retire with a reason");
console.log("The onus skill forbids a rerun, a sleep or a skip for a flaky check: find the cause, void it with --replace, or retire it.");
