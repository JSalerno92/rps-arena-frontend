// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Feedback, Pagination } from "./UI";

afterEach(cleanup);

it("retries without submitting the enclosing form", () => {
  const retry = vi.fn();
  render(<Feedback error="Offline" retry={retry} />);
  expect(screen.getByRole("alert").textContent).toContain("Offline");
  const button = screen.getByRole("button", { name: "Retry" });
  expect(button.getAttribute("type")).toBe("button");
  fireEvent.click(button);
  expect(retry).toHaveBeenCalledOnce();
});

it("advances offset and disables previous on the first page", () => {
  const change = vi.fn();
  render(<Pagination offset={0} count={20} onChange={change} />);
  expect(screen.getByRole("button", { name: "Previous" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(change).toHaveBeenCalledWith(20);
});

it("returns to the previous page and disables next on a short page", () => {
  const change = vi.fn();
  render(<Pagination offset={20} count={2} onChange={change} />);
  expect(screen.getByRole("button", { name: "Next" })).toHaveProperty(
    "disabled",
    true,
  );
  fireEvent.click(screen.getByRole("button", { name: "Previous" }));
  expect(change).toHaveBeenCalledWith(0);
});
