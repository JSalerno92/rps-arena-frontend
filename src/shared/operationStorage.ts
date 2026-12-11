import type { Operation } from "../api/client";

const prefix = "rps.pending.v1.";

export function loadOperation<T>(scope: string): Operation<T> | null {
  try {
    const raw = sessionStorage.getItem(prefix + scope);
    if (!raw) return null;
    const value = JSON.parse(raw) as Operation<T>;
    return typeof value?.key === "string" && value.payload !== undefined
      ? value
      : null;
  } catch {
    return null;
  }
}

export function storeOperation<T>(scope: string, value: Operation<T> | null) {
  if (value) sessionStorage.setItem(prefix + scope, JSON.stringify(value));
  else sessionStorage.removeItem(prefix + scope);
}
