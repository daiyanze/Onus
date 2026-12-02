// Price weights: each token class at its price relative to input, per model
// family. Part of bench/lib, so it is frozen with the bench hash. The first
// row whose `match` fits the model wins; `unweighted` is the fallback.
// The values follow the providers' list prices: cache read 0.1 of input,
// a five-minute cache write 1.25 (Anthropic); output 5 (Anthropic) and 8
// (OpenAI). Change a row only with a new bench hash.
export const WEIGHTS = [
  { name: "anthropic", match: /claude|opus|sonnet|haiku/i, input: 1, output: 5, cacheRead: 0.1, cacheWrite: 1.25 },
  { name: "openai", match: /gpt|codex|\bo\d/i, input: 1, output: 8, cacheRead: 0.1, cacheWrite: 1 },
  { name: "unweighted", match: /(?:)/, input: 1, output: 1, cacheRead: 1, cacheWrite: 1 },
];

export const weightsFor = (model) => WEIGHTS.find((w) => w.match.test(model ?? ""));

/**
 * Price-weighted tokens of one result, or null without usage. Codex counts
 * cached input inside input; the others report it apart.
 */
export function weighted(r) {
  const u = r.usage;
  if (!u) return null;
  const w = weightsFor(r.model ?? r.modelReported);
  const cacheRead = u.cacheRead ?? 0;
  const input = r.runtime === "codex" ? Math.max(0, (u.input ?? 0) - cacheRead) : (u.input ?? 0);
  return input * w.input + (u.output ?? 0) * w.output + cacheRead * w.cacheRead + (u.cacheWrite ?? 0) * w.cacheWrite;
}
