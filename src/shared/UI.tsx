export function Feedback({
  error,
  pending,
  retry,
}: {
  error?: string;
  pending?: boolean;
  retry?: () => void;
}) {
  return (
    <>
      {pending && <p role="status">Loading…</p>}
      {error && (
        <div role="alert">
          {error}{" "}
          {retry && (
            <button type="button" onClick={retry}>
              Retry
            </button>
          )}
        </div>
      )}
    </>
  );
}
export function Pagination({
  offset,
  count,
  onChange,
}: {
  offset: number;
  count: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="actions">
      <button disabled={offset === 0} onClick={() => onChange(offset - 20)}>
        Previous
      </button>
      <span>Page {offset / 20 + 1}</span>
      <button disabled={count < 20} onClick={() => onChange(offset + 20)}>
        Next
      </button>
    </div>
  );
}
