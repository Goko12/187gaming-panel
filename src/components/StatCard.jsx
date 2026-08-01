export default function StatCard({
  label,
  value,
  detail,
  accent = "text-white",
}) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
      <p className="text-sm text-zinc-500">{label}</p>

      <p className={`mt-3 text-3xl font-black ${accent}`}>
        {value}
      </p>

      <p className="mt-2 text-sm text-zinc-500">
        {detail}
      </p>
    </article>
  );
}
