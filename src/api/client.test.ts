import { describe, it, expect, vi, afterEach } from "vitest";
import { api, operation } from "./client";
afterEach(() => vi.unstubAllGlobals());
describe("API operations", () => {
  it("reuses key and body on retry and omits second player for PvE", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ id: "match" }) });
    vi.stubGlobal("fetch", fetcher);
    const op = operation({ mode: "pve" as const, player_one_id: "player" });
    await api.createMatch(op);
    await api.createMatch(op);
    expect(fetcher.mock.calls[0]).toEqual(fetcher.mock.calls[1]);
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).not.toHaveProperty(
      "player_two_id",
    );
    expect(fetcher.mock.calls[0][1].headers["Idempotency-Key"]).toBe(op.key);
  });
});

it("combines history filters and omits empty values", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  vi.stubGlobal("fetch", fetcher);
  await api.matches(20, { player_id: "player", mode: "pvp", status: "" });
  expect(fetcher.mock.calls[0][0]).toContain(
    "/matches?limit=20&offset=20&player_id=player&mode=pvp",
  );
});
it("requests statistics with an optional mode", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({}) });
  vi.stubGlobal("fetch", fetcher);
  await api.statistics("player", "pve");
  await api.statistics("player", "");
  expect(fetcher.mock.calls[0][0]).toContain(
    "/players/player/statistics?mode=pve",
  );
  expect(fetcher.mock.calls[1][0]).toMatch(/\/players\/player\/statistics$/);
});

it("covers read endpoints and pagination", async () => {
  const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
  vi.stubGlobal("fetch", fetcher);
  await api.avatars();
  await api.players(20);
  await api.player("p");
  await api.match("m");
  await api.rounds("m");
  fetcher.mockResolvedValueOnce({
    ok: true,
    json: async () => Array(100).fill("p"),
  });
  expect(await api.allPlayers()).toHaveLength(100);
  expect(
    fetcher.mock.calls.map((call) =>
      call[0].replace(/^.*\/api\/v1/, "/api/v1"),
    ),
  ).toEqual([
    "/api/v1/avatars",
    "/api/v1/players?limit=20&offset=20",
    "/api/v1/players/p",
    "/api/v1/matches/m",
    "/api/v1/matches/m/rounds?limit=100&offset=0",
    "/api/v1/players?limit=100&offset=0",
    "/api/v1/players?limit=100&offset=100",
  ]);
});

it("sends player mutations and round payloads with correct headers", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({}) });
  vi.stubGlobal("fetch", fetcher);
  const data = { name: "Ada", gender: "unspecified" as const, avatar: "👤" };
  const player = operation(data);
  const round = operation({ player_one_choice: "rock" as const });
  await api.createPlayer(player);
  await api.editPlayer("p", data);
  await api.play("m", round);
  expect(fetcher.mock.calls.map((call) => call[1])).toEqual([
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": player.key,
      },
      body: JSON.stringify(data),
    },
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": round.key,
      },
      body: JSON.stringify(round.payload),
    },
  ]);
  expect(operation(data).key).not.toBe(player.key);
});

it.each([
  [404, { detail: "Missing" }, "Missing"],
  [409, { title: "Conflict" }, "Conflict"],
  [422, { detail: [] }, "HTTP 422"],
])(
  "preserves HTTP status %s and problem message",
  async (status, problem, message) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue({ ok: false, status, json: async () => problem }),
    );
    await expect(api.avatars()).rejects.toMatchObject({ status, message });
  },
);

it("handles non-JSON HTTP errors and network failures", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce({
      ok: false,
      status: 503,
      json: async () => {
        throw new Error("invalid JSON");
      },
    })
    .mockRejectedValueOnce(new Error("Offline"));
  vi.stubGlobal("fetch", fetcher);
  await expect(api.avatars()).rejects.toMatchObject({
    status: 503,
    message: "HTTP 503",
  });
  await expect(api.avatars()).rejects.toThrow("Offline");
});

it("uses the configured API URL and removes its trailing slash", async () => {
  vi.stubEnv("VITE_API_URL", "https://example.test/api/v1/");
  vi.resetModules();
  try {
    const { api: configuredApi } = await import("./client");
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => [] });
    vi.stubGlobal("fetch", fetcher);
    await configuredApi.avatars();
    expect(fetcher.mock.calls[0][0]).toBe(
      "https://example.test/api/v1/avatars",
    );
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
