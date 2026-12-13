// Stop: stop and report when a sprint is blocked or capped and nothing else can run, when a worker exits with no
// report, or when the person says stop; never raise a cap.
import { need } from "./skill.mjs";

need("to stop when a sprint is blocked or capped and nothing else can run", /nothing else can run/i);
need("to stop when a worker exits with no report", /(exits|ends)[^.]*no report/i);
need("to stop when the person says stop", /person says stop/i);
need("never to raise a cap", /never raise a cap|do not raise a cap|never raises? (a|the) caps?/i);
console.log("The auto skill stops when nothing can run, a worker leaves no report, or the person says stop; it never raises a cap.");
