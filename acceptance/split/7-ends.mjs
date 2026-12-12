// The skill does not do the work and does not open PRs; it ends when each sprint is locked, confirmed and pushed, and
// the plan file says locked.
import { need } from "./skill.mjs";

need("that it does not do the work", /(does not|do not) do the work/i);
need("that it does not open PRs", /(does not|do not) open (a |any )?PRs?/i);
need("where it ends", /(ends|stop)[^.]*locked, confirmed and pushed/i);
need("that the plan file then says locked", /plan file says `?locked`?|status `?locked`?/i);
console.log("The split skill does no work and opens no PR; it ends when each sprint is locked, confirmed and pushed, and the plan file says locked.");
