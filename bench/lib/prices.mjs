// List prices in US$ per million tokens, per model, for counting the cost of
// a trial call by call from its transcript (`gateway-env`,
// `docs/plans/decisive-bench.md`, "Money"). Part of bench/lib, so frozen with
// the bench hash. A model with tiers by size prices each call at the tier its
// own input (input + cache read + cache write) falls in. `peak` is the
// highest multiplier the provider applies at some hours; the money cap counts
// with it, so a cap is never passed at a dearer hour.
export const PRICES = [
  {
    name: "deepseek-v4.1-flash",
    match: /deepseek-v4\.1-flash/i,
    source: "OpenCode Go, as PR #147 read it",
    peak: 2,
    tiers: [{ upTo: Infinity, input: 0.15, output: 0.6, cacheRead: 0.003, cacheWrite: 0.15 }],
  },
];

export const priceFor = (model) => (model ? PRICES.find((p) => p.match.test(model)) ?? null : null);

/** US$ of one call, at the tier of its own size; null without a price. */
export function callCost(price, u) {
  if (!price) return null;
  const size = (u.input ?? 0) + (u.cacheRead ?? 0) + (u.cacheWrite ?? 0);
  const t = price.tiers.find((x) => size <= x.upTo) ?? price.tiers.at(-1);
  return ((u.input ?? 0) * t.input + (u.output ?? 0) * t.output + (u.cacheRead ?? 0) * t.cacheRead + (u.cacheWrite ?? 0) * t.cacheWrite) / 1e6;
}

/**
 * The cost of a trial: summed over its calls when the transcript gives them,
 * else over its usage totals as one call; `peakUsd` at the provider's
 * highest multiplier. Null when the model has no price.
 */
export function trialCost(model, calls, usage) {
  const price = priceFor(model);
  if (!price) return null;
  const list = calls?.length ? calls : usage ? [usage] : [];
  if (!list.length) return null;
  const usd = list.reduce((t, c) => t + callCost(price, c), 0);
  return { usd, peakUsd: usd * price.peak, calls: calls?.length ? calls.length : null, price: price.name };
}
