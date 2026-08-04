export default function LogPanel({ logs }) {
  return (
    <article className="rounded-xl border border-white/5 bg-[#111116] p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">Son Aktiviteler</p>
          <h2 className="mt-1 text-base font-black">Canlı Loglar</h2>
        </div>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
      </div>
      <div className="space-y-2">
        {logs.map((log) => (
          <div key={`${log.time}-${log.message}`} className="flex gap-3 rounded-lg border border-white/5 bg-black/20 p-3">
            <span className="font-mono text-[10px] text-zinc-700">{log.time}</span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-wider text-emerald-500">{log.type}</p>
              <p className="mt-0.5 truncate text-xs text-zinc-400">{log.message}</p>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}
