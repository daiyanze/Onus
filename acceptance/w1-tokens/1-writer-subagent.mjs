// Criterion: in bench/lib/token-audit.mjs a subagent whose first prompt names
// `writer.md` has the role `writer`, and only then is the main session `lead`;
// a transcript with no such subagent gives the same audit as before.
// Surface: `node bench/lib/token-audit.mjs` on fixture transcripts.
import { deepStrictEqual } from "node:assert";
import { audit, check, fail, show, SUMS, transcripts } from "./lib.mjs";

// The audit that token-audit.mjs gave for the "none" fixture when this check was written.
const BEFORE = {"calls":2,"weighted":2000,"byRole":{"writer":{"calls":1,"toolCalls":0,"input":1000,"output":{"tokens":100,"thinking":0,"text":100},"cacheRead":0,"cacheWrite":0,"weighted":1500,"tools":{}},"checks":{"calls":1,"toolCalls":0,"input":300,"output":{"tokens":40,"thinking":0,"text":40},"cacheRead":0,"cacheWrite":0,"weighted":500,"tools":{}}},"byCategory":{"skillLoads":{"toolCalls":0,"weighted":0},"docReads":{"toolCalls":0,"weighted":0},"candidateScan":{"toolCalls":0,"weighted":0},"ciWait":{"toolCalls":0,"weighted":0},"tests":{"toolCalls":0,"weighted":0},"review":{"toolCalls":0,"weighted":0},"logRows":{"toolCalls":0,"weighted":0},"other":{"toolCalls":0,"weighted":2000}},"output":{"thinking":0,"text":140},"toolCallsBeforeFirstEdit":null,"tokensAfterFirstFailedFix":0,"cacheAfterWait":[],"skillsLoaded":[],"reviewRan":false,"callUsage":[{"input":1000,"output":100,"cacheRead":0,"cacheWrite":0},{"input":300,"output":40,"cacheRead":0,"cacheWrite":0}]};

check(() => {
  const r = audit(transcripts("writer")).byRole;
  const want = { lead: SUMS.main, writer: SUMS.writer, checks: SUMS.author };
  const got = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.weighted]));
  try { deepStrictEqual(got, want); } catch {
    fail(`with a subagent whose first prompt names writer.md, wanted the roles lead ${SUMS.main}, writer ${SUMS.writer}, checks ${SUMS.author}; got ${show(r)}`);
  }
  const none = audit(transcripts("none"));
  if (none.byRole.lead) fail(`with no writer subagent, the main session is lead (${none.byRole.lead.weighted}); it must stay writer`);
  try { deepStrictEqual(none, BEFORE); } catch {
    fail(`with no writer subagent, the audit changed from before (roles now: ${show(none.byRole)}; before: writer 1500, checks 500)`);
  }
  return `token-audit.mjs: a subagent whose first prompt names writer.md is writer (${SUMS.writer}) and the main session is lead (${SUMS.main}); with no such subagent the main session stays writer and the whole audit is the same as before`;
});
