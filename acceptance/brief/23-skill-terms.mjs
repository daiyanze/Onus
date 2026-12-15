// The brief skill says that each term states what it adds to the task after → (a check, a method or an edge case), and that a
// term that adds nothing is cut.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "the form <term>: <meaning> → <what it adds>", /<term>: <meaning> → <what it adds>/);
need(SKILL, t, "that what a term adds is a check, a method or an edge case", /check[^.]*method[^.]*edge case/i);
need(SKILL, t, "that a term that adds nothing is cut", /term that adds nothing[^.]*(cut|out)/i);
console.log("The brief skill says that each term states what it adds after →, and cuts a term that adds nothing.");
