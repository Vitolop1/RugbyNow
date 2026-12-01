import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
const formalRequire = createRequire(`${process.cwd()}/tests/formal-runtime.cjs`);
formalRequire("tsx/cjs");
import type { AdDeliveryStatus, AdLifecycle } from "../lib/advertisingLifecycle";
const { initialAdLifecycle, isAdPlacementHidden, transitionAdLifecycle } = formalRequire("../lib/advertisingLifecycle.ts") as typeof import("../lib/advertisingLifecycle");

const statuses: AdDeliveryStatus[] = ["waiting", "requested", "filled", "unfilled", "unfill-optimized", "timeout", "error", "unavailable"];
const providerStatuses = ["filled", "unfilled", "unfill-optimized"] as const;

test("formal grid: visibility, finite size and the lifetime request flag gate every request", () => {
  assert.deepEqual(initialAdLifecycle(), {delivery: "waiting", requested: false});
  for (const delivery of statuses) for (const requested of [false, true]) {
    for (const visible of [false, true]) for (const width of [-Infinity, NaN, -1, 0, 99, 99.9, 100, 101, 300, Infinity]) {
      const before = Object.freeze({delivery, requested});
      const after = transitionAdLifecycle(before, {type: "request", visible, width});
      const allowed = !requested && visible && Number.isFinite(width) && width >= 100;
      assert.deepEqual(after, allowed ? {delivery: "requested", requested: true} : before);
      assert.deepEqual(transitionAdLifecycle(after, {type: "request", visible: true, width: 300}), after.requested ? after : {delivery: "requested", requested: true});
    }
  }
});

test("formal grid: source statuses and timeout cannot lose an accepted request or manufacture one", () => {
  for (const delivery of statuses) for (const requested of [false, true]) {
    const before: AdLifecycle = Object.freeze({delivery, requested});
    const timeout = transitionAdLifecycle(before, {type: "timeout"});
    assert.equal(timeout.requested, requested);
    assert.equal(timeout.delivery, delivery === "requested" ? "timeout" : delivery);
    for (const type of ["error", "unavailable"] as const) {
      const resolved = transitionAdLifecycle(before, {type});
      assert.equal(resolved.delivery, type);
      assert.equal(resolved.requested, requested);
    }
    for (const value of [null, "", "unknown", "pending", ...providerStatuses]) {
      const after = transitionAdLifecycle(before, {type: "status", value});
      const recognized = providerStatuses.includes(value as typeof providerStatuses[number]);
      assert.equal(after.delivery, requested && recognized ? value : delivery);
      assert.equal(after.requested, requested);
    }
  }
});

test("formal grid: hidden states and late provider responses preserve the single-request rule", () => {
  for (const delivery of statuses) {
    assert.equal(isAdPlacementHidden(delivery), ["unfilled", "timeout", "error", "unavailable"].includes(delivery));
  }
  const accepted = transitionAdLifecycle(initialAdLifecycle(), {type: "request", visible: true, width: 100});
  const timedOut = transitionAdLifecycle(accepted, {type: "timeout"});
  for (const value of providerStatuses) {
    const recovered = transitionAdLifecycle(timedOut, {type: "status", value});
    assert.equal(recovered.delivery, value);
    assert.deepEqual(transitionAdLifecycle(recovered, {type: "request", visible: true, width: 300}), recovered);
  }
});
