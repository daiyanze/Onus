// The checks skill: before the lock, each check is proved to pass on a correct implementation in a temp copy that is then discarded, and to fail now.
import { flat, need } from "./skill.mjs";

const FILE = "skills/checks/SKILL.md", text = flat(FILE);
need(FILE, text, "that each check must pass on a correct implementation before the lock", /pass(es)? (on|with|for) a correct (implementation|work)/i);
need(FILE, text, "a temp or throwaway copy for that implementation", /(temp|throwaway|scratch)[^.]*(copy|folder)/i);
need(FILE, text, "that the trial implementation is discarded", /(discard|throw away|delete|remove)[^.]*(copy|implementation)/i);
console.log("The checks skill says: prove each check passes on a correct implementation in a temp copy, then discard it.");
