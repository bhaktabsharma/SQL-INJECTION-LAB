export function RequestResponseView({
  requestLine,
  executedQuery,
  responseBody,
  error,
}: {
  requestLine: string;
  executedQuery?: string;
  responseBody: unknown;
  error?: string;
}) {
  return (
    <div className="grid gap-3">
      <div>
        <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">Request</p>
        <pre className="code-panel text-ink-300">{requestLine}</pre>
      </div>

      {executedQuery && (
        <div>
          <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">Executed SQL query</p>
          <pre className="code-panel text-signal-blue">{executedQuery}</pre>
        </div>
      )}

      <div>
        <p className="text-xs text-ink-500 mb-1 uppercase tracking-wide">Response</p>
        <pre className={`code-panel ${error ? "text-signal-red" : "text-ink-100"} max-h-64 overflow-y-auto`}>
          {error ? error : JSON.stringify(responseBody, null, 2)}
        </pre>
      </div>
    </div>
  );
}
