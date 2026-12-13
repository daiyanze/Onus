// Progress: one line after each sprint in the form of ship step 6; at the end the epic table of ship step 7 and at most
// 3 lines of what the person must do. Numbers come only from the scripts, never from a worker's words.
import { need } from "./skill.mjs";

need("one line after each sprint, in the form of ship step 6", /one line/i, /step 6/i);
need("the epic table of ship step 7 at the end", /table/i, /step 7/i);
need("at most 3 lines of what the person must do", /at most 3 lines/i, /person must do/i);
need("that numbers come only from the scripts", /numbers[^.]*only from the scripts|only the scripts[^.]*numbers/i);
need("never from a worker's words", /never from a worker's words|not from a worker's words/i);
console.log("The auto skill posts one line for each sprint and the epic table, with numbers only from the scripts.");
