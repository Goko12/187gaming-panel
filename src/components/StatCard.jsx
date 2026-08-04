export default function StatCard({ label, value, detail, accent = "text-white", icon = "•" }) {
  return (
    <article className="rounded-xl border border-white/5 bg-[#111116] p-4 shadow-[0_12px_40px_rgba(0,0,0,.18)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-600">{label}</p>
          <p className={`mt-2 text-2xl font-black ${accent}`}>{value}</p>
          <p className="mt-1 text-[11px] text-zinc-600">{detail}</p>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-sm text-zinc-500">{icon}</span>
      </div>
    </article>
  );
}
