import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Feedback, Pagination } from "../shared/UI";
import type { Match, Mode } from "../api/contracts";
import styles from "./Insights.module.css";

function usePlayers() {
  return useQuery({ queryKey: ["players", "all"], queryFn: api.allPlayers });
}
function ModeSelect({
  value,
  change,
}: {
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label>
      Mode
      <select value={value} onChange={(e) => change(e.target.value)}>
        <option value="">All modes</option>
        <option value="pve">Player vs Computer</option>
        <option value="pvp">Player vs Player</option>
      </select>
    </label>
  );
}
export function History() {
  const players = usePlayers();
  const [player, setPlayer] = useState("");
  const [mode, setMode] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const filters = { player_id: player, mode, status };
  const q = useQuery({
    queryKey: ["matches", filters, offset],
    queryFn: () => api.matches(offset, filters),
  });
  const name = (id: string | null) =>
    id
      ? (players.data?.find((p) => p.id === id)?.name ?? "Player")
      : "Computer";
  return (
    <>
      <p className="eyebrow">THE RECORD BOOK</p>
      <h1>Match history</h1>
      <section className={`panel ${styles.filters}`}>
        <label>
          Player
          <select
            value={player}
            onChange={(e) => {
              setPlayer(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">All players</option>
            {players.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.avatar} {p.name}
              </option>
            ))}
          </select>
        </label>
        <ModeSelect
          value={mode}
          change={(v) => {
            setMode(v);
            setOffset(0);
          }}
        />
        <label>
          Status
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setOffset(0);
            }}
          >
            <option value="">All statuses</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </section>
      <Feedback
        pending={q.isPending || players.isPending}
        error={q.error?.message || players.error?.message}
        retry={() => {
          void q.refetch();
          void players.refetch();
        }}
      />
      {q.data?.length === 0 && (
        <p>No matches on this page. Try another filter.</p>
      )}
      <div className={styles.records}>
        {q.data?.map((m) => (
          <article className="panel" key={m.id}>
            <p className="eyebrow">
              {m.mode.toUpperCase()} ·{" "}
              {m.status === "completed" ? "Completed" : "In progress"}
            </p>
            <h2>
              {name(m.player_one_id)}{" "}
              <span className={styles.score}>
                {m.player_one_score} : {m.player_two_score}
              </span>{" "}
              {name(m.player_two_id)}
            </h2>
            <p>{new Date(m.created_at).toLocaleString()}</p>
            <p>
              {m.winner
                ? `Winner: ${m.winner === "player_one" ? name(m.player_one_id) : m.winner === "player_two" ? name(m.player_two_id) : "Draw"}`
                : "Match in progress"}
            </p>
            <Link className="primary" to={`/history/${m.id}`}>
              View details
            </Link>
          </article>
        ))}
      </div>
      <Pagination
        offset={offset}
        count={q.data?.length ?? 0}
        onChange={setOffset}
      />
    </>
  );
}
export function MatchDetail() {
  const { id = "" } = useParams();
  const q = useQuery({ queryKey: ["match", id], queryFn: () => api.match(id) });
  const rounds = useQuery({
    queryKey: ["rounds", id],
    queryFn: () => api.rounds(id),
  });
  const players = usePlayers();
  const name = (id: string | null) =>
    id
      ? (players.data?.find((p) => p.id === id)?.name ?? "Player")
      : "Computer";
  const m = q.data;
  const winner = (r: Match["winner"]) =>
    r === "player_one"
      ? name(m?.player_one_id ?? null)
      : r === "player_two"
        ? name(m?.player_two_id ?? null)
        : r === "draw"
          ? "Draw"
          : "Pending";
  return (
    <>
      <Link to="/history">← Match history</Link>
      <h1>Match details</h1>
      <Feedback
        pending={q.isPending || rounds.isPending || players.isPending}
        error={
          q.error?.message || rounds.error?.message || players.error?.message
        }
        retry={() => {
          void q.refetch();
          void rounds.refetch();
          void players.refetch();
        }}
      />
      {m && (
        <section className="panel">
          <p className="eyebrow">
            {m.mode.toUpperCase()} · {m.status.replace("_", " ")}
          </p>
          <h2>
            {name(m.player_one_id)} {m.player_one_score} : {m.player_two_score}{" "}
            {name(m.player_two_id)}
          </h2>
          <p>Result: {winner(m.winner)}</p>
          <p>Started: {new Date(m.created_at).toLocaleString()}</p>
          {m.completed_at && (
            <p>Completed: {new Date(m.completed_at).toLocaleString()}</p>
          )}
          <Link className="primary" to={`/arena/${id}`}>
            {m.status === "completed" ? "Open arena" : "Resume match"}
          </Link>
        </section>
      )}
      <section className="panel">
        <h2>Rounds</h2>
        {rounds.data?.length === 0 && <p>No rounds yet.</p>}
        {rounds.data?.map((r) => (
          <div className="round" key={r.id}>
            <span>#{r.round_number}</span>
            <span>
              {r.player_one_choice} vs {r.player_two_choice}
            </span>
            <strong>{winner(r.result)}</strong>
          </div>
        ))}
      </section>
    </>
  );
}
export function Statistics() {
  const players = usePlayers();
  const [params, setParams] = useSearchParams();
  const player = params.get("player") ?? "";
  const [mode, setMode] = useState("");
  const q = useQuery({
    queryKey: ["statistics", player, mode],
    queryFn: () => api.statistics(player, mode as Mode | ""),
    enabled: !!player,
  });
  const s = q.data;
  const total = Object.values(s?.move_distribution ?? {}).reduce(
    (a, b) => a + b,
    0,
  );
  return (
    <>
      <p className="eyebrow">KNOW YOUR GAME</p>
      <h1>Player statistics</h1>
      <section className={`panel ${styles.filters}`}>
        <label>
          Player
          <select
            value={player}
            onChange={(e) =>
              setParams(e.target.value ? { player: e.target.value } : {})
            }
          >
            <option value="">Select a player</option>
            {players.data?.map((p) => (
              <option key={p.id} value={p.id}>
                {p.avatar} {p.name}
              </option>
            ))}
          </select>
        </label>
        <ModeSelect value={mode} change={setMode} />
      </section>
      <Feedback
        pending={players.isPending || (!!player && q.isPending)}
        error={players.error?.message || q.error?.message}
        retry={() => {
          void players.refetch();
          if (player) void q.refetch();
        }}
      />
      {!player && <p>Select a player to see their performance.</p>}
      {s && (
        <>
          <section className={styles.metrics}>
            {[
              ["Matches", s.total_matches],
              ["Completed", s.completed_matches],
              ["In progress", s.in_progress_matches],
              ["Wins", s.won_matches],
              ["Losses", s.lost_matches],
              ["Win rate", `${s.win_percentage.toFixed(1)}%`],
            ].map(([label, value]) => (
              <article className="panel" key={label}>
                <p>{label}</p>
                <strong>{value}</strong>
              </article>
            ))}
          </section>
          <section className="panel">
            <h2>Round results</h2>
            <p>
              Won: {s.won_rounds} · Lost: {s.lost_rounds} · Drawn:{" "}
              {s.drawn_rounds}
            </p>
            <h2>Move distribution</h2>
            {total === 0 && <p>No moves recorded yet.</p>}
            {["rock", "paper", "scissors"].map((move) => (
              <div className={styles.bar} key={move}>
                <label>
                  {move}: {s.move_distribution[move] ?? 0}
                  <progress
                    max={total || 1}
                    value={s.move_distribution[move] ?? 0}
                  />
                </label>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
