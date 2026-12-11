import { useRef, useState } from "react";
import { ApiError, operation, type Operation } from "../api/client";
import { loadOperation, storeOperation } from "./operationStorage";

export function useOperation<T, R>(
  scope: string,
  send: (op: Operation<T>) => Promise<R>,
  onSuccess: (result: R) => void,
) {
  const [initial] = useState(() => loadOperation<T>(scope));
  const saved = useRef<Operation<T> | null>(initial);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(
    initial
      ? "An unfinished request was recovered. Retry to reconcile it."
      : "",
  );
  const [retryable, setRetryable] = useState(!!initial);
  async function run(payload?: T) {
    if (busy.current) return;
    if (!saved.current && payload !== undefined)
      saved.current = operation(payload);
    if (!saved.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      storeOperation(scope, saved.current);
      const result = await send(saved.current);
      storeOperation(scope, null);
      saved.current = null;
      setRetryable(false);
      onSuccess(result);
    } catch (e) {
      const uncertain = !(e instanceof ApiError) || e.status >= 500;
      if (!uncertain) {
        try {
          storeOperation(scope, null);
          saved.current = null;
        } catch {
          setRetryable(true);
          setError(
            "Unable to clear pending request storage. Retry to reconcile it.",
          );
          return;
        }
      }
      setRetryable(uncertain);
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { run, pending, error, retryable, locked: pending || retryable };
}
