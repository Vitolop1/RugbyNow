import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {createRequire} from "node:module";
import ts from "typescript";

// Run the real React placement effect with controlled browser boundaries. The
// browser smoke check additionally covers DOM layout; no Google request is made.
function placementHarness(approval: "ready" | "not-approved" = "ready") {
  const nativeRequire = createRequire(import.meta.url);
  const source = fs.readFileSync(path.resolve("app/components/AdvertisingPlacement.tsx"), "utf8");
  const js = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true}}).outputText;
  let visible = false, width = 0, pushes = 0;
  const attributes = new Map<string, string>();
  const ad = {getAttribute: (key: string) => attributes.get(key) ?? null, getBoundingClientRect: () => ({width, top: 10, bottom: 110}), getClientRects: () => visible ? [{}] : []};
  const refs: {current: unknown}[] = [], states: unknown[] = [];
  const timers = new Map<number, {run: () => void; dueAt: number}>();
  let now = 0;
  let timerId = 0, refIndex = 0, stateIndex = 0;
  let effect: (() => void | (() => void)) | undefined;
  let intersection: (entries: {isIntersecting: boolean}[]) => void = () => {};
  let resize: () => void = () => {};
  let mutation: () => void = () => {};
  let shouldThrow = false;
  const hooks = {
    useRef(initial: unknown) {const index = refIndex++; return refs[index] ??= {current: index === 0 ? ad : initial};},
    useState(initial: unknown) {const index = stateIndex++; if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial; return [states[index], (value: unknown) => {states[index] = typeof value === "function" ? value(states[index]) : value;}];},
    useEffect(next: () => void | (() => void)) {effect = next;},
  };
  const exports: {default?: (props: {placement: string}) => {props: Record<string, unknown>}} = {};
  const context = {
    exports,
    require(id: string) {
      if (id === "react") return hooks;
      if (id === "react/jsx-runtime") return {jsx: (type: unknown, props: unknown) => ({type, props}), jsxs: (type: unknown, props: unknown) => ({type, props})};
      if (id === "next/link") return () => null;
      if (id === "@/lib/usePrefs") return {usePrefs: () => ({lang: "es"})};
      if (id === "@/lib/advertising") return {getAdDeliveryStatus: () => approval, AD_PUBLISHER: "ca-pub-test", AD_UNITS: {rail: "123", leaderboard: "456"}};
      if (id === "@/lib/analytics") return {trackProductEvent() {}};
      if (id.startsWith("@/")) return nativeRequire(path.resolve(id.slice(2)));
      return nativeRequire(id);
    },
    window: {setTimeout: (fn: () => void, delay = 0) => {timers.set(++timerId, {run: fn, dueAt: now + delay}); return timerId;}, clearTimeout: (id: number) => timers.delete(id), adsbygoogle: {push() {pushes++; if (shouldThrow) throw new Error("blocked request");}}},
    Date: class extends Date {static now() {return now;}},
    location: {hostname: "rugby.example.test"}, innerHeight: 800,
    MutationObserver: class {constructor(callback: () => void) {mutation = callback;} observe() {} disconnect() {}},
    IntersectionObserver: class {constructor(callback: typeof intersection) {intersection = callback;} observe() {} disconnect() {}},
    ResizeObserver: class {constructor(callback: () => void) {resize = callback;} observe() {} disconnect() {}},
  };
  vm.runInNewContext(js, context, {filename: "AdvertisingPlacement.cjs"});
  const render = () => {refIndex = 0; stateIndex = 0; return exports.default!({placement: "rail"});};
  render();
  let cleanup = effect?.();
  return {
    render,
    pushes: () => pushes,
    pendingTimers: () => timers.size,
    wait(milliseconds = 12000) {now += milliseconds; const pending = [...timers.entries()].filter(([, timer]) => timer.dueAt <= now); pending.forEach(([id, timer]) => {timers.delete(id); timer.run();});},
    show() {visible = true; width = 300; intersection([{isIntersecting: true}]); resize();},
    status(value: string) {attributes.set("data-ad-status", value); mutation();},
    failRequest() {shouldThrow = true;},
    reconnect() {if (typeof cleanup === "function") cleanup(); render(); cleanup = effect?.();},
    cleanup() {if (typeof cleanup === "function") cleanup();},
  };
}

test("AC1: an offscreen placement stays eligible after twelve seconds without a request", () => {
  const placement = placementHarness();
  assert.equal(placement.pendingTimers(), 0, "waiting for visibility must not start a delivery timeout");
  placement.wait();
  assert.equal(placement.render().props.hidden, false, "waiting space must not self-hide");
  assert.equal(placement.pushes(), 0);
  placement.show();
  assert.equal(placement.pushes(), 1);
  placement.cleanup();
});

test("AC2: repeated visibility and resize observations queue exactly one request", () => {
  const placement = placementHarness();
  placement.show(); placement.show(); placement.show();
  assert.equal(placement.pushes(), 1);
  assert.equal(placement.pendingTimers(), 1);
  placement.cleanup();
  assert.equal(placement.pendingTimers(), 0);
});

test("AC3: a late fill recovers a timed out placement without another request", () => {
  const placement = placementHarness();
  placement.show(); placement.wait();
  let tree = placement.render();
  assert.equal(tree.props.hidden, true);
  const inventory = (tree.props.children as {props: Record<string, unknown>}[])[1];
  assert.equal(inventory.props["data-delivery"], "timeout", "a delivery timeout differs from unavailable configuration");
  placement.status("filled");
  tree = placement.render();
  assert.equal(tree.props.hidden, false);
  placement.show();
  assert.equal(placement.pushes(), 1);
  placement.cleanup();
});

test("AC2/AC3: effect cleanup and reattachment retain the pending request timeout", () => {
  const placement = placementHarness();
  placement.show();
  placement.wait(5000);
  placement.reconnect();
  assert.equal(placement.pushes(), 1);
  assert.equal(placement.pendingTimers(), 1, "reattaching observers must preserve the original pending delivery deadline");
  placement.wait(6999);
  assert.equal(placement.render().props.hidden, false);
  placement.wait(1);
  assert.equal(placement.render().props.hidden, true);
  placement.status("filled");
  assert.equal(placement.render().props.hidden, false);
  placement.cleanup();
});

test("AC4: empty and failed requests collapse; unknown statuses preserve a filled placement", () => {
  const empty = placementHarness(); empty.show(); empty.status("unfilled");
  assert.equal(empty.render().props.hidden, true); empty.cleanup();
  const failed = placementHarness(); failed.failRequest(); failed.show();
  assert.equal(failed.render().props.hidden, true);
  failed.show(); assert.equal(failed.pushes(), 1, "a thrown request must not be repeatedly queued"); failed.cleanup();
  const filled = placementHarness(); filled.show(); filled.status("filled"); filled.status("unrecognized"); filled.wait();
  assert.equal(filled.render().props.hidden, false); filled.cleanup();
});

test("unapproved site never renders inventory or requests a slot even when visible", () => {
  const placement = placementHarness("not-approved");
  placement.show();
  placement.wait();
  assert.equal(placement.pushes(), 0);
  assert.equal(placement.pendingTimers(), 0);
  assert.equal(placement.render().props.hidden, true);
  assert.equal(placement.render().props["data-delivery"], "not-approved");
  assert.equal(placement.render().props.children, undefined);
  placement.cleanup();
});
