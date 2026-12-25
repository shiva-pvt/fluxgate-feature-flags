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

test("FeatureFlagEngine supports not_in, startsWith, evaluateAll, and strict validation", () => {
  const engine = new FeatureFlagEngine();
  engine.defineFlag({
    key: "beta-sidebar",
    enabled: true,
    rolloutPct: 0,
    rules: [
      {
        conditions: [
          { attribute: "region", op: "not_in", value: ["restricted"] },
          { attribute: "email", op: "startsWith", value: "eng-" },
        ],
        variant: "internal-preview",
      },
    ],
  });

  engine.defineFlag({ key: "dark-mode", enabled: true, rolloutPct: 100 });

  assert.equal(engine.getFlag("beta-sidebar")?.key, "beta-sidebar");
  assert.equal(engine.getFlag("unknown"), null);
  assert.equal(engine.listFlags().length, 2);

  const all = engine.evaluateAll({ userId: 0, region: "us-east", email: "eng-alice@pulsegrid.dev" });
  assert.equal(all["beta-sidebar"].enabled, true);
  assert.equal(all["beta-sidebar"].variant, "internal-preview");
  assert.equal(all["dark-mode"].enabled, true);

  assert.equal(engine.evaluate("beta-sidebar", { region: "restricted", email: "eng-alice@pulsegrid.dev" }).enabled, false);
  assert.equal(engine.deleteFlag("beta-sidebar"), true);
  assert.equal(engine.deleteFlag("beta-sidebar"), false);
  assert.equal(engine.getFlag("beta-sidebar"), null);
  assert.throws(() => engine.defineFlag({ key: "", rolloutPct: 50 }), TypeError);
  assert.throws(() => engine.defineFlag({ key: "nan-pct", rolloutPct: Number.NaN }), RangeError);
});
