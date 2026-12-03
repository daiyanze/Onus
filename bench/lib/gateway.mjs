// The trial's environment under --gateway (`docs/plans/decisive-bench.md`,
// "Reaching a model with no key in the session"). Stripping keys from the
// trial is not enough: the agent runs as the same user and can read its
// parent's environment (/proc/<pid>/environ on Linux). So under a gateway
// the harness itself must hold no key: it refuses to start when one is set.

/** Names that hold a secret: a key, token, password or credential. */
export const SECRET_NAME = /(_KEY|_APIKEY|_TOKEN|_SECRET|_PASSWORD|_PASSWD|_CREDENTIALS?)$/i;

/** The names of every variable in `env` that looks like it holds a secret. */
export const secretNames = (env) => Object.keys(env).filter((k) => SECRET_NAME.test(k)).sort();

/** Claude Code's model variables: under a gateway with --model, each names that model. */
export const MODEL_VARS = ["ANTHROPIC_MODEL", "ANTHROPIC_DEFAULT_OPUS_MODEL", "ANTHROPIC_DEFAULT_SONNET_MODEL", "ANTHROPIC_DEFAULT_HAIKU_MODEL", "ANTHROPIC_SMALL_FAST_MODEL", "CLAUDE_CODE_SUBAGENT_MODEL"];

/** `env` for a trial behind the gateway at `url`: no secret, a placeholder token, and the model variables. */
export function gatewayEnv(env, url, model) {
  const out = {};
  for (const [k, v] of Object.entries(env)) if (!SECRET_NAME.test(k)) out[k] = v;
  out.ANTHROPIC_BASE_URL = url;
  out.ANTHROPIC_AUTH_TOKEN = "bench-placeholder";
  if (model) for (const k of MODEL_VARS) out[k] = model;
  return out;
}

/** Whether a trial used one model: true or false from the runtime's report, null when it reports none. */
export function oneModel(reported) {
  const models = (reported ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return models.length ? models.length === 1 : null;
}
