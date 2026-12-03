// The gateway's environment, the one-model check and the cost counted call by call.
import assert from "node:assert/strict";
import { test } from "node:test";
import { gatewayEnv, MODEL_VARS, oneModel, secretNames } from "../lib/gateway.mjs";
import { callCost, priceFor, trialCost } from "../lib/prices.mjs";

test("gateway env: no secret, a placeholder token, the base URL, and every model variable naming --model", () => {
  const env = gatewayEnv({ PATH: "/bin", OPENCODE_API_KEY: "k", GH_TOKEN: "t", X_APIKEY: "a", DB_PASSWORD: "p", AWS_CREDENTIALS: "c", MY_SECRET: "s" }, "http://127.0.0.1:9", "deepseek-v4.1-flash");
  assert.deepEqual(secretNames(env), ["ANTHROPIC_AUTH_TOKEN"]);
  assert.equal(env.ANTHROPIC_AUTH_TOKEN, "bench-placeholder");
  assert.equal(env.ANTHROPIC_BASE_URL, "http://127.0.0.1:9");
  assert.equal(env.PATH, "/bin");
  assert.equal(MODEL_VARS.length, 6);
  for (const k of MODEL_VARS) assert.equal(env[k], "deepseek-v4.1-flash", k);
  assert.equal(gatewayEnv({}, "http://localhost:1", null).ANTHROPIC_MODEL, undefined);
});

test("oneModel: one model true, two false, none reported null", () => {
  assert.equal(oneModel("deepseek-v4.1-flash"), true);
  assert.equal(oneModel("deepseek-v4.1-flash,claude-haiku-5-5"), false);
  assert.equal(oneModel(null), null);
  assert.equal(oneModel(""), null);
});

test("cost: call by call at the list price, and at the peak multiplier", () => {
  const p = priceFor("deepseek-v4.1-flash");
  // 1M input at 0.15, 1M output at 0.60, 1M cache read at 0.003.
  assert.equal(callCost(p, { input: 1e6, output: 1e6, cacheRead: 1e6, cacheWrite: 0 }), 0.15 + 0.6 + 0.003);
  const c = trialCost("deepseek-v4.1-flash", [{ input: 1e6, output: 0 }, { input: 0, output: 1e6 }], null);
  assert.equal(c.calls, 2);
  assert.ok(Math.abs(c.usd - 0.75) < 1e-12);
  assert.ok(Math.abs(c.peakUsd - 1.5) < 1e-12);
  assert.equal(trialCost("fake-model", [{ input: 1 }], null), null, "no price, no cost");
  assert.equal(trialCost("deepseek-v4.1-flash", null, { input: 2e6, output: 0 }).usd, 0.3, "usage totals when no calls");
});

test("cost: a model with tiers by size prices each call at its own tier", () => {
  const p = { peak: 1, tiers: [{ upTo: 1000, input: 1, output: 1, cacheRead: 1, cacheWrite: 1 }, { upTo: Infinity, input: 2, output: 2, cacheRead: 2, cacheWrite: 2 }] };
  assert.equal(callCost(p, { input: 1000, output: 0 }), 1000 / 1e6);
  assert.equal(callCost(p, { input: 600, cacheRead: 600, output: 0 }), (600 * 2 + 600 * 2) / 1e6);
});
