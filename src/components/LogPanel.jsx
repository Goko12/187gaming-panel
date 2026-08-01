export default function LogPanel({ logs }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
      <p className="text-sm text-zinc-500">Son Aktiviteler</p>
      <h2 className="mb-5 text-xl font-bold">Canlı Loglar</h2>

      <div className="space-y-4">
        {logs.map((log) => (
          <div
            key={`${log.time}-${log.message}`}
            className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-zinc-600">{log.time}</p>

              <span className="rounded-full bg-zinc-800 px-2 py-1 text-[10px] uppercase tracking-wider text-zinc-400">
                {log.type}
              </span>
            </div>

            <p className="mt-2 text-sm text-zinc-300">
              {log.message}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}
