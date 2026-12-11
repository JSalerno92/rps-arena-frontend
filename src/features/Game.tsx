import styles from "./Game.module.css";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Choice, Mode, Match, Moves, CreateMatch } from "../api/contracts";
import { useOperation } from "../shared/useOperation";
import { Feedback } from "../shared/UI";
import { PlayerForm } from "./Players";
const choices: { value: Choice; icon: string }[] = [
  { value: "rock", icon: "✊" },
  { value: "paper", icon: "✋" },
  { value: "scissors", icon: "✌️" },
];
export function NewGame() {
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>("pve");
  const [one, setOne] = useState("");
  const [two, setTwo] = useState("");
  const [adding, setAdding] = useState(false);
  const q = useQuery({ queryKey: ["players", "all"], queryFn: api.allPlayers });
  const op = useOperation("new-match", api.createMatch, (m) =>
    nav(`/arena/${m.id}`),
  );
  return (
    <>
      <h1>Enter the arena</h1>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          void op.run({
            mode,
            player_one_id: one,
            ...(mode === "pvp" ? { player_two_id: two } : {}),
          });
        }}
      >
        <fieldset disabled={op.locked}>
          <label>
            Mode
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
            >
              <option value="pve">Player vs Computer</option>
              <option value="pvp">Local Player vs Player</option>
            </select>
          </label>
          <label>
            Player one
            <select
              required
              value={one}
              onChange={(e) => setOne(e.target.value)}
            >
              <option value="">Select player</option>
              {q.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.avatar} {p.name}
                </option>
              ))}
            </select>
          </label>
          {mode === "pvp" && (
            <label>
              Player two
              <select
                required
                value={two}
                onChange={(e) => setTwo(e.target.value)}
              >
                <option value="">Select player</option>
                {q.data
                  ?.filter((p) => p.id !== one)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.avatar} {p.name}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <button disabled={!one || (mode === "pvp" && (!two || one === two))}>
            Start match
          </button>
        </fieldset>
        <Feedback
          pending={op.pending || q.isPending}
          error={op.error || q.error?.message}
          retry={
            op.retryable
              ? () => void op.run()
              : q.isError
                ? () => void q.refetch()
                : undefined
          }
        />
      </form>
      <button disabled={op.locked} onClick={() => setAdding(!adding)}>
        Register a player
      </button>
      {adding && <PlayerForm done={() => setAdding(false)} />}
    </>
  );
}
export function Game() {
  const { id } = useParams();
  return id ? <Arena key={id} id={id} /> : null;
}
function Arena({ id }: { id: string }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const match = useQuery({
    queryKey: ["match", id],
    queryFn: () => api.match(id),
  });
  const rounds = useQuery({
    queryKey: ["rounds", id],
    queryFn: () => api.rounds(id),
  });
  const m = match.data;
  const one = useQuery({
    queryKey: ["player", m?.player_one_id],
    queryFn: () => api.player(m!.player_one_id),
    enabled: !!m,
  });
  const two = useQuery({
    queryKey: ["player", m?.player_two_id],
    queryFn: () => api.player(m!.player_two_id!),
    enabled: !!m?.player_two_id,
  });
  const [first, setFirst] = useState<Choice | null>(null);
  const [handoff, setHandoff] = useState(false);
  const play = useOperation<Moves, Awaited<ReturnType<typeof api.play>>>(
    `round:${id}`,
    (op) => api.play(id, op),
    () => {
      setFirst(null);
      setHandoff(false);
      void qc.invalidateQueries({ queryKey: ["match", id] });
      void qc.invalidateQueries({ queryKey: ["rounds", id] });
      void qc.invalidateQueries({ queryKey: ["matches"] });
      void qc.invalidateQueries({ queryKey: ["statistics"] });
    },
  );
  const rematch = useOperation<CreateMatch, Match>(
    `rematch:${id}`,
    api.createMatch,
    (x) => nav(`/arena/${x.id}`),
  );
  const names = [
    one.data?.name ?? "Player one",
    m?.mode === "pve" ? "Computer" : (two.data?.name ?? "Player two"),
  ];
  const result = (r: string | null) =>
    r === "draw"
      ? "Draw"
      : r === "player_one"
        ? names[0]
        : r === "player_two"
          ? names[1]
          : "—";
  const blocked =
    play.locked ||
    match.isFetching ||
    rounds.isFetching ||
    match.isError ||
    rounds.isError;
  function choose(c: Choice) {
    if (!m || blocked) return;
    if (m.mode === "pve") void play.run({ player_one_choice: c });
    else if (!first) {
      setFirst(c);
      setHandoff(true);
    } else void play.run({ player_one_choice: first, player_two_choice: c });
  }
  return (
    <>
      <h1>Game arena</h1>
      <Feedback
        pending={match.isPending || rounds.isPending}
        error={
          match.error?.message ||
          rounds.error?.message ||
          one.error?.message ||
          two.error?.message
        }
        retry={() => {
          void match.refetch();
          void rounds.refetch();
          if (m) void one.refetch();
          if (m?.player_two_id) void two.refetch();
        }}
      />
      {m && (
        <>
          <section className={`score panel ${styles.score}`}>
            <div>
              <span className="avatar">{one.data?.avatar ?? "👤"}</span>
              <h2>{names[0]}</h2>
            </div>
            <strong>
              {m.player_one_score} : {m.player_two_score}
            </strong>
            <div>
              <span className="avatar">
                {m.mode === "pve" ? "🤖" : (two.data?.avatar ?? "👤")}
              </span>
              <h2>{names[1]}</h2>
            </div>
          </section>
          <section className={`panel arena ${styles.arena}`} aria-live="polite">
            {rounds.data?.length ? (
              <p className={styles.resolution} key={rounds.data.at(-1)?.id}>
                Last round: {result(rounds.data.at(-1)?.result ?? null)}
              </p>
            ) : null}
            {m.status === "completed" ? (
              <>
                <h2>🏆 {result(m.winner)} wins!</h2>
                <button
                  disabled={rematch.locked || blocked}
                  onClick={() =>
                    void rematch.run({
                      mode: m.mode,
                      player_one_id: m.player_one_id,
                      ...(m.player_two_id
                        ? { player_two_id: m.player_two_id }
                        : {}),
                    })
                  }
                >
                  Rematch
                </button>
              </>
            ) : handoff ? (
              <>
                <h2>Pass the device to {names[1]}</h2>
                <p>The first move is hidden.</p>
                <button onClick={() => setHandoff(false)}>Ready</button>
              </>
            ) : (
              <>
                <h2>{first ? names[1] : names[0]}, choose your move</h2>
                <div className={`moves ${styles.moves}`}>
                  {choices.map((c) => (
                    <button
                      disabled={blocked}
                      key={c.value}
                      onClick={() => choose(c.value)}
                    >
                      <span>{c.icon}</span>
                      {c.value}
                    </button>
                  ))}
                </div>
              </>
            )}
            <Feedback
              pending={play.pending || rematch.pending}
              error={play.error || rematch.error}
              retry={
                play.retryable
                  ? () => void play.run()
                  : rematch.retryable
                    ? () => void rematch.run()
                    : undefined
              }
            />
            {play.error && !play.retryable && (
              <button
                onClick={() => {
                  setFirst(null);
                  setHandoff(false);
                  void match.refetch();
                  void rounds.refetch();
                }}
              >
                Refresh and reset selection
              </button>
            )}
          </section>
          <section className="panel">
            <h2>Round history</h2>
            {rounds.data?.length === 0 && <p>No rounds yet.</p>}
            {rounds.data?.map((r) => (
              <div className="round" key={r.id}>
                <span>#{r.round_number}</span>
                <span>
                  {r.player_one_choice} vs {r.player_two_choice}
                </span>
                <strong>{result(r.result)}</strong>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}
