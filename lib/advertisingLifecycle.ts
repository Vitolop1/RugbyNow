// Prompt: prompts/advertising-lifecycle.prompt.md

export type AdDeliveryStatus = "waiting" | "requested" | "filled" | "unfilled" | "unfill-optimized" | "timeout" | "error" | "unavailable";
export type AdLifecycle = {delivery: AdDeliveryStatus; requested: boolean};
export type AdLifecycleEvent =
  | {type: "request"; visible: boolean; width: number}
  | {type: "status"; value: string | null}
  | {type: "timeout" | "error" | "unavailable"};

export function initialAdLifecycle(): AdLifecycle {
  return {delivery: "waiting", requested: false};
}

export function transitionAdLifecycle(state: AdLifecycle, event: AdLifecycleEvent): AdLifecycle {
  if (event.type === "request") {
    if (state.requested || !event.visible || !Number.isFinite(event.width) || event.width < 100) return state;
    return {delivery: "requested", requested: true};
  }
  if (event.type === "status") {
    if (!state.requested || (event.value !== "filled" && event.value !== "unfilled" && event.value !== "unfill-optimized")) return state;
    return {...state, delivery: event.value};
  }
  if (event.type === "timeout") return state.delivery === "requested" ? {...state, delivery: "timeout"} : state;
  return {...state, delivery: event.type};
}

export function isAdPlacementHidden(status: AdDeliveryStatus): boolean {
  return status === "unfilled" || status === "timeout" || status === "error" || status === "unavailable";
}
