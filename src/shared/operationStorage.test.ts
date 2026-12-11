// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { loadOperation, storeOperation } from "./operationStorage";

afterEach(() => sessionStorage.clear());

it("preserves the exact operation across reads and isolates scopes", () => {
  const op = { key: "key", payload: { choice: "rock" } };
  storeOperation("round:one", op);
  expect(loadOperation("round:one")).toEqual(op);
  expect(loadOperation("round:two")).toBeNull();
  storeOperation("round:one", null);
  expect(loadOperation("round:one")).toBeNull();
});

it("ignores malformed stored JSON", () => {
  sessionStorage.setItem("rps.pending.v1.bad", "{");
  expect(loadOperation("bad")).toBeNull();
});

it("rejects stored operations with missing keys or payloads", () => {
  sessionStorage.setItem("rps.pending.v1.bad", JSON.stringify({ key: "key" }));
  expect(loadOperation("bad")).toBeNull();
  sessionStorage.setItem("rps.pending.v1.bad", JSON.stringify({ payload: {} }));
  expect(loadOperation("bad")).toBeNull();
});
