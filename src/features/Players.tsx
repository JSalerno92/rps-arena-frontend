import { Link } from "react-router-dom";
import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Gender, Player, PlayerInput } from "../api/contracts";
import { useOperation } from "../shared/useOperation";
import { Feedback, Pagination } from "../shared/UI";
export function PlayerForm({
  player,
  done,
}: {
  player?: Player;
  done: () => void;
}) {
  const qc = useQueryClient();
  const avatars = useQuery({ queryKey: ["avatars"], queryFn: api.avatars });
  const [name, setName] = useState(player?.name ?? "");
  const [gender, setGender] = useState<Gender>(player?.gender ?? "unspecified");
  const [avatar, setAvatar] = useState(player?.avatar ?? "");
  function success() {
    void qc.invalidateQueries({ queryKey: ["players"] });
    if (player) void qc.invalidateQueries({ queryKey: ["player", player.id] });
    done();
  }
  const create = useOperation(
    player ? `edit:${player.id}` : "new-player",
    api.createPlayer,
    success,
  );
  const edit = useMutation({
    mutationFn: (data: PlayerInput) => api.editPlayer(player!.id, data),
    onSuccess: success,
  });
  const locked = create.locked || edit.isPending;
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        const data = { name: name.trim(), gender, avatar };
        if (player) edit.mutate(data);
        else void create.run(data);
      }}
    >
      <h2>{player ? "Edit player" : "New player"}</h2>
      <fieldset disabled={locked}>
        <label>
          Name
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Gender
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as Gender)}
          >
            {["unspecified", "male", "female", "other"].map((g) => (
              <option key={g} value={g}>
                {g[0].toUpperCase() + g.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <p>Choose an avatar</p>
        <div className="avatars">
          {avatars.data?.map((a) => (
            <button
              type="button"
              key={a.id}
              title={a.label}
              aria-label={a.label}
              aria-pressed={avatar === a.emoji}
              onClick={() => setAvatar(a.emoji)}
            >
              {a.emoji}
            </button>
          ))}
        </div>
        <button disabled={!name.trim() || !avatar}>Save player</button>
      </fieldset>
      <Feedback
        pending={avatars.isPending || (locked && !create.retryable)}
        error={avatars.error?.message || create.error || edit.error?.message}
        retry={
          create.retryable
            ? () => void create.run()
            : avatars.isError
              ? () => void avatars.refetch()
              : undefined
        }
      />
    </form>
  );
}
export function Players() {
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Player | "new" | null>(null);
  const q = useQuery({
    queryKey: ["players", offset],
    queryFn: () => api.players(offset),
  });
  return (
    <>
      <h1>Players</h1>
      <button onClick={() => setEditing("new")}>New player</button>
      {editing && (
        <PlayerForm
          key={editing === "new" ? "new" : editing.id}
          player={editing === "new" ? undefined : editing}
          done={() => setEditing(null)}
        />
      )}
      <Feedback
        pending={q.isPending}
        error={q.error?.message}
        retry={() => void q.refetch()}
      />
      <div className="cards">
        {q.data?.map((p) => (
          <article className="panel" key={p.id}>
            <span className="avatar">{p.avatar}</span>
            <h2>{p.name}</h2>
            <p>{p.gender}</p>
            <div className="actions">
              <button onClick={() => setEditing(p)}>Edit</button>
              <Link className="primary" to={`/statistics?player=${p.id}`}>
                Stats
              </Link>
            </div>
          </article>
        ))}
      </div>
      {q.data?.length === 0 && <p>No players on this page.</p>}
      <Pagination
        offset={offset}
        count={q.data?.length ?? 0}
        onChange={setOffset}
      />
    </>
  );
}
