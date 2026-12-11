import { expect, test } from "@playwright/test";

test("home navigation and theme work on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/v1/players?**", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Rock.");
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(page.locator(".shell")).toHaveAttribute("data-theme", "light");
  await page.getByRole("link", { name: "Players" }).click();
  await expect(page.getByText("No players on this page.")).toBeVisible();
});
