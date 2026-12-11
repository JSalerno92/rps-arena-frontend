import type {
  Avatar,
  Player,
  PlayerInput,
  Match,
  CreateMatch,
  Moves,
  PlayOutput,
  Round,
  Mode,
  StatisticsOutput,
} from "./contracts";
import { v4 as uuidv4 } from "uuid";
const base = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/$/, "");
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export interface Operation<T> {
  key: string;
  payload: T;
}
export function operation<T>(payload: T): Operation<T> {
  return {
    key: uuidv4(),
    payload,
  };
}
export async function request<T>(
  path: string,
  method = "GET",
  payload?: unknown,
  key?: string,
): Promise<T> {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(payload !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      typeof problem?.detail === "string"
        ? problem.detail
        : problem?.title || `HTTP ${response.status}`,
    );
  }
  return response.json() as Promise<T>;
}
export async function allPages<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let offset = 0; ; offset += 100) {
    const page = await request<T[]>(`${path}?limit=100&offset=${offset}`);
    items.push(...page);
    if (page.length < 100) return items;
  }
}
export const api = {
  matches: (offset: number, filters: Record<string, string>) => {
    const params = new URLSearchParams({ limit: "20", offset: String(offset) });
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    return request<Match[]>(`/matches?${params}`);
  },
  statistics: (id: string, mode: Mode | "") =>
    request<StatisticsOutput>(
      `/players/${id}/statistics${mode ? `?mode=${mode}` : ""}`,
    ),
  avatars: () => request<Avatar[]>("/avatars"),
  players: (offset: number) =>
    request<Player[]>(`/players?limit=20&offset=${offset}`),
  allPlayers: () => allPages<Player>("/players"),
  player: (id: string) => request<Player>(`/players/${id}`),
  createPlayer: (op: Operation<PlayerInput>) =>
    request<Player>("/players", "POST", op.payload, op.key),
  editPlayer: (id: string, data: PlayerInput) =>
    request<Player>(`/players/${id}`, "PATCH", data),
  createMatch: (op: Operation<CreateMatch>) =>
    request<Match>("/matches", "POST", op.payload, op.key),
  match: (id: string) => request<Match>(`/matches/${id}`),
  rounds: (id: string) => allPages<Round>(`/matches/${id}/rounds`),
  play: (id: string, op: Operation<Moves>) =>
    request<PlayOutput>(`/matches/${id}/rounds`, "POST", op.payload, op.key),
};
