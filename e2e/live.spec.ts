import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import type { Avatar, Match, Player } from "../src/api/contracts";

test("live backend: local PvP completes and survives reload", async ({
  page,
  request,
}) => {
  test.skip(process.env.PLAYWRIGHT_LIVE !== "1", "Requires a running test API");
  const avatarsResponse = await request.get("/api/v1/avatars");
  expect(avatarsResponse.ok()).toBe(true);
  const avatars: Avatar[] = await avatarsResponse.json();
  expect(avatars.length).toBeGreaterThan(0);
  async function createPlayer(): Promise<Player> {
    const response = await request.post("/api/v1/players", {
      headers: { "Idempotency-Key": randomUUID() },
      data: {
        name: `E2E ${randomUUID().slice(0, 8)}`,
        gender: "unspecified",
        avatar: avatars[0].emoji,
      },
    });
    expect(response.ok()).toBe(true);
    return response.json();
  }
  const one = await createPlayer();
  const two = await createPlayer();
  await page.goto("/arena");
  await page.getByLabel("Mode").selectOption("pvp");
  await page.getByLabel("Player one").selectOption(one.id);
  await page.getByLabel("Player two").selectOption(two.id);
  await page.getByRole("button", { name: "Start match" }).click();
  await expect(page).toHaveURL(/\/arena\/.+/);
  for (let round = 0; round < 2; round++) {
    await page.getByRole("button", { name: /rock/i }).click();
    await page.getByRole("button", { name: "Ready" }).click();
    await page.getByRole("button", { name: /scissors/i }).click();
    await expect(page.locator(".score strong")).toHaveText(`${round + 1} : 0`);
  }
  await expect(page.getByRole("heading", { name: /wins!/ })).toBeVisible();
  const id = page.url().split("/").at(-1);
  const response = await request.get(`/api/v1/matches/${id}`);
  expect(response.ok()).toBe(true);
  const match: Match = await response.json();
  expect(match.status).toBe("completed");
  expect(match.player_one_score).toBe(2);
  await page.reload();
  await expect(page.getByRole("heading", { name: /wins!/ })).toBeVisible();
});
