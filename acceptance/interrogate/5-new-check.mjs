// A kept finding becomes a new check that fails now, added with onus lock --add, then the work is fixed and onus verify
// runs again; a finding that the person must decide goes to the person; the adversary applies no fix.
import { read, flat, need, SKILL } from "./doc.mjs";

const t = flat(read(SKILL));
need(SKILL, t, "a new check file in the sprint", /acceptance\/<sprint>\/<n>-<name>/);
need(SKILL, t, "that the new check fails now", /fails now/i);
need(SKILL, t, "onus lock --add", /onus lock <sprint> --add/);
need(SKILL, t, "onus verify again after the fix", /onus verify[^.]*again|again[^.]*onus verify/i);
need(SKILL, t, "a decision of the person goes to the person", /(out of scope|changes the request)[^.]*person|person[^.]*(out of scope|changes the request)/i);
need(SKILL, t, "no fix by the adversary", /(adversar[^.]*(no|not)[^.]*fix|(no|not)[^.]*fix[^.]*adversar)/i);
console.log("A kept finding becomes a check added with onus lock --add; the work is fixed and verified again; no adversary fixes.");
