import test from "node:test";
import assert from "node:assert/strict";
import { FeatureFlagEngine, computeBucket } from "../src/index.mjs";

test("FeatureFlagEngine evaluates kill switches, targeting rules, and deterministic sticky buckets", () => {
  const engine = new FeatureFlagEngine();
  engine.defineFlag({
    key: "new-checkout-v2",
    enabled: true,
    rolloutPct: 25,
    rules: [{ conditions: [{ attribute: "tier", op: "eq", value: "enterprise" }], variant: "enterprise-beta" }],
  });

  const ent = engine.evaluate("new-checkout-v2", { userId: "u-99", tier: "enterprise" });
  assert.equal(ent.enabled, true);
  assert.equal(ent.variant, "enterprise-beta");
  assert.equal(ent.reason, "RULE_MATCH");

  const first = engine.evaluate("new-checkout-v2", { userId: "user-42" });
  const second = engine.evaluate("new-checkout-v2", { userId: "user-42" });
  assert.deepEqual(first, second);
  assert.equal(computeBucket("new-checkout-v2", "user-42"), computeBucket("new-checkout-v2", "user-42"));

  engine.defineFlag({ key: "new-checkout-v2", enabled: false });
  assert.equal(engine.evaluate("new-checkout-v2", { userId: "u-99", tier: "enterprise" }).reason, "KILL_SWITCH");
});
