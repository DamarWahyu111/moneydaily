const ACTION_LOADING_EVENT = "kas:action-loading";

export function setActionLoading(active: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(ACTION_LOADING_EVENT, { detail: { active } }));
}

export { ACTION_LOADING_EVENT };
