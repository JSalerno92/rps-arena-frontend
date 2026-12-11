// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { api } from "../api/client";
import type { Player, Match, StatisticsOutput } from "../api/contracts";

const date = "2026-01-01T00:00:00Z";
const ada: Player = {
  id: "a",
  name: "Ada",
  gender: "female",
  avatar: "👩",
  created_at: date,
  updated_at: date,
};
const bob: Player = { ...ada, id: "b", name: "Bob" };
const match: Match = {
  id: "m",
  mode: "pvp",
  player_one_id: "a",
  player_two_id: "b",
  player_one_score: 2,
  player_two_score: 0,
  status: "completed",
  winner: "player_one",
  created_at: date,
  completed_at: date,
};
const stats: StatisticsOutput = {
  player_id: "a",
  mode: null,
  total_matches: 1,
  completed_matches: 1,
  in_progress_matches: 0,
  won_matches: 1,
  lost_matches: 0,
  win_percentage: 100,
  won_rounds: 2,
  lost_rounds: 0,
  drawn_rounds: 0,
  move_distribution: { rock: 2 },
};
function open(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it("toggles and persists theme, and handles unknown routes", () => {
  open("/missing");
  expect(screen.getByRole("heading", { name: "Page not found" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Toggle color theme" }));
  expect(localStorage.getItem("theme")).toBe("light");
  fireEvent.click(
    within(screen.getByRole("main")).getByRole("link", { name: "Home" }),
  );
  expect(screen.getByRole("link", { name: "Play now" })).toBeTruthy();
});

it("creates a player from the players screen", async () => {
  vi.spyOn(api, "players").mockResolvedValue([ada]);
  vi.spyOn(api, "avatars").mockResolvedValue([
    { id: "1", emoji: "👩", label: "Woman" },
  ]);
  const create = vi.spyOn(api, "createPlayer").mockResolvedValue(ada);
  open("/players");
  await screen.findByRole("heading", { name: "Ada" });
  fireEvent.click(screen.getByRole("button", { name: "New player" }));
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: " Ada " },
  });
  fireEvent.change(screen.getByLabelText("Gender"), {
    target: { value: "female" },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Woman" }));
  fireEvent.click(screen.getByRole("button", { name: "Save player" }));
  await waitFor(() =>
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: { name: "Ada", gender: "female", avatar: "👩" },
      }),
    ),
  );
});

it("filters history and opens persisted match details", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada, bob]);
  const matches = vi.spyOn(api, "matches").mockResolvedValue([match]);
  vi.spyOn(api, "match").mockResolvedValue(match);
  vi.spyOn(api, "rounds").mockResolvedValue([]);
  open("/history");
  await screen.findByText("Winner: Ada");
  fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "pvp" } });
  await waitFor(() =>
    expect(matches).toHaveBeenCalledWith(0, {
      player_id: "",
      mode: "pvp",
      status: "",
    }),
  );
  fireEvent.click(await screen.findByRole("link", { name: "View details" }));
  expect(await screen.findByText("Result: Ada")).toBeTruthy();
});

it("loads player statistics and changes mode", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada]);
  const statistics = vi.spyOn(api, "statistics").mockResolvedValue(stats);
  open("/statistics?player=a");
  expect(await screen.findByText("100.0%")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "pvp" } });
  await waitFor(() => expect(statistics).toHaveBeenCalledWith("a", "pvp"));
});

it("shows a completed arena and requests a rematch", async () => {
  vi.spyOn(api, "match").mockResolvedValue(match);
  vi.spyOn(api, "rounds").mockResolvedValue([]);
  vi.spyOn(api, "player").mockImplementation(async (id) =>
    id === "a" ? ada : bob,
  );
  const create = vi
    .spyOn(api, "createMatch")
    .mockResolvedValue({ ...match, id: "next" });
  open("/arena/m");
  await screen.findByRole("heading", { name: /Ada wins/ });
  fireEvent.click(screen.getByRole("button", { name: "Rematch" }));
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      payload: { mode: "pvp", player_one_id: "a", player_two_id: "b" },
    }),
  );
});

it("starts a local PvP match with distinct players", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada, bob]);
  vi.spyOn(api, "match").mockResolvedValue(match);
  vi.spyOn(api, "rounds").mockResolvedValue([]);
  vi.spyOn(api, "player").mockResolvedValue(ada);
  const create = vi.spyOn(api, "createMatch").mockResolvedValue(match);
  open("/arena");
  await screen.findByRole("option", { name: /Ada/ });
  fireEvent.change(screen.getByLabelText("Mode"), { target: { value: "pvp" } });
  fireEvent.change(screen.getByLabelText("Player one"), {
    target: { value: "a" },
  });
  fireEvent.change(screen.getByLabelText("Player two"), {
    target: { value: "b" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Start match" }));
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      payload: { mode: "pvp", player_one_id: "a", player_two_id: "b" },
    }),
  );
  expect(
    await screen.findByRole("heading", { name: "Game arena" }),
  ).toBeTruthy();
});

it("plays a PvE round and reconciles the server score", async () => {
  const initial: Match = {
    ...match,
    mode: "pve",
    player_two_id: null,
    status: "in_progress",
    winner: null,
    completed_at: null,
    player_one_score: 0,
  };
  const finished: Match = {
    ...initial,
    status: "completed",
    winner: "player_two",
    player_two_score: 2,
  };
  const round = {
    id: "r",
    match_id: "m",
    round_number: 1,
    player_one_choice: "rock",
    player_two_choice: "paper",
    result: "player_two",
    created_at: date,
  } as const;
  vi.spyOn(api, "match")
    .mockResolvedValueOnce(initial)
    .mockResolvedValue(finished);
  vi.spyOn(api, "rounds").mockResolvedValueOnce([]).mockResolvedValue([round]);
  vi.spyOn(api, "player").mockResolvedValue(ada);
  const play = vi
    .spyOn(api, "play")
    .mockResolvedValue({ round, match: finished });
  open("/arena/m");
  await screen.findByRole("heading", { name: "Ada, choose your move" });
  await waitFor(() =>
    expect(
      (screen.getByRole("button", { name: /rock/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: /rock/ }));
  expect(play).toHaveBeenCalledWith(
    "m",
    expect.objectContaining({ payload: { player_one_choice: "rock" } }),
  );
  expect(
    await screen.findByRole("heading", { name: /Computer wins/ }),
  ).toBeTruthy();
  expect(screen.getByText("Last round: Computer")).toBeTruthy();
});

it("hides the first PvP move and submits both choices together", async () => {
  const initial: Match = {
    ...match,
    status: "in_progress",
    winner: null,
    completed_at: null,
    player_one_score: 0,
  };
  const round = {
    id: "r",
    match_id: "m",
    round_number: 1,
    player_one_choice: "rock",
    player_two_choice: "rock",
    result: "draw",
    created_at: date,
  } as const;
  vi.spyOn(api, "match").mockResolvedValue(initial);
  vi.spyOn(api, "rounds").mockResolvedValueOnce([]).mockResolvedValue([round]);
  vi.spyOn(api, "player").mockImplementation(async (id) =>
    id === "a" ? ada : bob,
  );
  const play = vi
    .spyOn(api, "play")
    .mockResolvedValue({ round, match: initial });
  open("/arena/m");
  await screen.findByRole("heading", { name: "Bob" });
  await waitFor(() =>
    expect(
      (screen.getByRole("button", { name: /rock/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: /rock/ }));
  expect(play).not.toHaveBeenCalled();
  expect(screen.getByText("The first move is hidden.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ready" }));
  fireEvent.click(screen.getByRole("button", { name: /rock/ }));
  expect(play).toHaveBeenCalledWith(
    "m",
    expect.objectContaining({
      payload: { player_one_choice: "rock", player_two_choice: "rock" },
    }),
  );
  expect(await screen.findByText("Last round: Draw")).toBeTruthy();
});

it("starts PvE without a second player and opens registration", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada]);
  vi.spyOn(api, "avatars").mockResolvedValue([]);
  vi.spyOn(api, "match").mockResolvedValue(match);
  vi.spyOn(api, "rounds").mockResolvedValue([]);
  vi.spyOn(api, "player").mockResolvedValue(ada);
  const create = vi.spyOn(api, "createMatch").mockResolvedValue(match);
  open("/arena");
  await screen.findByRole("option", { name: /Ada/ });
  fireEvent.click(screen.getByRole("button", { name: "Register a player" }));
  expect(
    await screen.findByRole("heading", { name: "New player" }),
  ).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Register a player" }));
  fireEvent.change(screen.getByLabelText("Player one"), {
    target: { value: "a" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Start match" }));
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({ payload: { mode: "pve", player_one_id: "a" } }),
  );
  await screen.findByRole("heading", { name: "Game arena" });
});

it("edits a player and closes the form after success", async () => {
  vi.spyOn(api, "players").mockResolvedValue([ada]);
  vi.spyOn(api, "avatars").mockResolvedValue([]);
  const edit = vi
    .spyOn(api, "editPlayer")
    .mockResolvedValue({ ...ada, name: "Ada Updated" });
  open("/players");
  fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: " " } });
  expect(
    (screen.getByRole("button", { name: "Save player" }) as HTMLButtonElement)
      .disabled,
  ).toBe(true);
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Ada Updated" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save player" }));
  await waitFor(() =>
    expect(edit).toHaveBeenCalledWith("a", {
      name: "Ada Updated",
      gender: "female",
      avatar: "👩",
    }),
  );
  await waitFor(() =>
    expect(screen.queryByRole("heading", { name: "Edit player" })).toBeNull(),
  );
});

it("retries failed player listing and shows the empty state", async () => {
  vi.spyOn(api, "players")
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValue([]);
  open("/players");
  expect(await screen.findByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByText("No players on this page.")).toBeTruthy();
});

it("filters history by player and status and handles empty results", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada]);
  const matches = vi.spyOn(api, "matches").mockResolvedValue([]);
  open("/history");
  await screen.findByText("No matches on this page. Try another filter.");
  await screen.findByRole("option", { name: /Ada/ });
  fireEvent.change(screen.getByLabelText("Player"), { target: { value: "a" } });
  fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "in_progress" },
  });
  await waitFor(() =>
    expect(matches).toHaveBeenCalledWith(0, {
      player_id: "a",
      mode: "",
      status: "in_progress",
    }),
  );
});

it("shows an unfinished computer match and round results", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([]);
  vi.spyOn(api, "match").mockResolvedValue({
    ...match,
    mode: "pve",
    player_two_id: null,
    status: "in_progress",
    winner: null,
    completed_at: null,
  });
  vi.spyOn(api, "rounds").mockResolvedValue([
    {
      id: "r",
      match_id: "m",
      round_number: 1,
      player_one_choice: "rock",
      player_two_choice: "paper",
      result: "player_two",
      created_at: date,
    },
    {
      id: "r2",
      match_id: "m",
      round_number: 2,
      player_one_choice: "rock",
      player_two_choice: "rock",
      result: "draw",
      created_at: date,
    },
  ]);
  open("/history/m");
  expect(await screen.findByText("Result: Pending")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Resume match" })).toBeTruthy();
  expect(await screen.findByText("Draw")).toBeTruthy();
});

it("selects and clears a statistics player with no recorded moves", async () => {
  vi.spyOn(api, "allPlayers").mockResolvedValue([ada]);
  const statistics = vi
    .spyOn(api, "statistics")
    .mockResolvedValue({ ...stats, move_distribution: {} });
  open("/statistics");
  expect(
    screen.getByText("Select a player to see their performance."),
  ).toBeTruthy();
  await screen.findByRole("option", { name: /Ada/ });
  expect(statistics).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Player"), { target: { value: "a" } });
  expect(await screen.findByText("No moves recorded yet.")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Player"), { target: { value: "" } });
  expect(
    screen.getByText("Select a player to see their performance."),
  ).toBeTruthy();
});
