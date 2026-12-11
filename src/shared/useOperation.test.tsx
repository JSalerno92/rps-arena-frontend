// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ApiError } from "../api/client";
import { loadOperation } from "./operationStorage";
import { useOperation } from "./useOperation";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

it("replays the original operation after remount", async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce("ok");
  const success = vi.fn();
  const first = renderHook(() => useOperation("test", send, success));
  await act(async () => first.result.current.run({ choice: "rock" }));
  expect(first.result.current.retryable).toBe(true);
  const saved = loadOperation("test");
  expect(saved).not.toBeNull();
  first.unmount();
  const second = renderHook(() => useOperation("test", send, success));
  expect(second.result.current.locked).toBe(true);
  await act(async () => second.result.current.run());
  expect(send.mock.calls[1][0]).toEqual(saved);
  expect(success).toHaveBeenCalledWith("ok");
  expect(loadOperation("test")).toBeNull();
});

it("clears a definitively rejected request", async () => {
  const send = vi.fn().mockRejectedValue(new ApiError(422, "Invalid"));
  const hook = renderHook(() => useOperation("test", send, vi.fn()));
  await act(async () => hook.result.current.run({ choice: "rock" }));
  expect(hook.result.current.locked).toBe(false);
  expect(loadOperation("test")).toBeNull();
});

it("suppresses concurrent submissions", async () => {
  const send = vi.fn().mockResolvedValue("ok");
  const hook = renderHook(() => useOperation("test", send, vi.fn()));
  await act(async () => {
    await Promise.all([
      hook.result.current.run({ choice: "rock" }),
      hook.result.current.run({ choice: "paper" }),
    ]);
  });
  expect(send).toHaveBeenCalledOnce();
});

it("retains the request if clearing storage after rejection fails", async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(new ApiError(422, "Invalid"))
    .mockResolvedValueOnce("ok");
  const hook = renderHook(() => useOperation("test", send, vi.fn()));
  const remove = vi
    .spyOn(Storage.prototype, "removeItem")
    .mockImplementationOnce(() => {
      throw new Error("Storage unavailable");
    });
  try {
    await act(async () => hook.result.current.run({ choice: "rock" }));
    expect(hook.result.current.retryable).toBe(true);
    expect(hook.result.current.error).toContain("Unable to clear");
    await act(async () => hook.result.current.run());
    expect(send.mock.calls[0][0]).toEqual(send.mock.calls[1][0]);
  } finally {
    remove.mockRestore();
  }
});

it("ignores an empty retry and retains an HTTP 503 operation", async () => {
  const send = vi.fn().mockRejectedValue(new ApiError(503, "Unavailable"));
  const hook = renderHook(() => useOperation("test", send, vi.fn()));
  await act(async () => hook.result.current.run());
  expect(send).not.toHaveBeenCalled();
  await act(async () => hook.result.current.run({ choice: "rock" }));
  expect(hook.result.current.retryable).toBe(true);
  expect(loadOperation("test")).not.toBeNull();
});

it("retains an uncertain request when rejection is not an Error", async () => {
  const send = vi.fn().mockRejectedValue("unexpected rejection");
  const hook = renderHook(() => useOperation("test", send, vi.fn()));
  await act(async () => hook.result.current.run({ choice: "rock" }));
  expect(hook.result.current.error).toBe("Request failed");
  expect(hook.result.current.retryable).toBe(true);
  expect(loadOperation("test")).toEqual(send.mock.calls[0][0]);
});
