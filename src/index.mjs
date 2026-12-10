import { createHash } from "node:crypto";

/**
 * Computes deterministic bucket in [0, 9999] (0.01% granularity) for sticky rollouts.
 */
export function computeBucket(flagKey, subjectKey) {
  const digest = createHash("sha256").update(`${flagKey}:${subjectKey}`).digest();
  const num = digest.readUInt32BE(0);
  return num % 10000;
}

function matchesCondition(context, cond) {
  const actual = context?.[cond.attribute];
  if (cond.op === "eq") return actual === cond.value;
  if (cond.op === "in") return Array.isArray(cond.value) && cond.value.includes(actual);
  if (cond.op === "gte") return typeof actual === "number" && actual >= cond.value;
  return false;
}

/**
 * Progressive delivery feature flag & experiment evaluator.
 */
export class FeatureFlagEngine {
  constructor() {
    this.flags = new Map();
  }

  defineFlag({
    key,
    enabled = true,
    rolloutPct = 0,
    rules = [],
    defaultVariant = "control",
    rolloutVariant = "treatment",
  }) {
    if (rolloutPct < 0 || rolloutPct > 100) {
      throw new RangeError("rolloutPct must be between 0 and 100");
    }
    this.flags.set(key, { key, enabled, rolloutPct, rules, defaultVariant, rolloutVariant });
  }

  evaluate(flagKey, context = {}) {
    const flag = this.flags.get(flagKey);
    if (!flag || !flag.enabled) {
      return { enabled: false, variant: flag ? flag.defaultVariant : "off", reason: "KILL_SWITCH" };
    }

    for (const rule of flag.rules) {
      if (rule.conditions.every((c) => matchesCondition(context, c))) {
        return { enabled: true, variant: rule.variant || flag.rolloutVariant, reason: "RULE_MATCH" };
      }
    }

    const subjectKey = String(context.userId || context.tenantId || "anonymous");
    const bucket = computeBucket(flagKey, subjectKey);
    const active = bucket < Math.round(flag.rolloutPct * 100);
    return {
      enabled: active,
      variant: active ? flag.rolloutVariant : flag.defaultVariant,
      reason: active ? "PERCENTAGE_ROLLOUT" : "DEFAULT",
    };
  }
}
