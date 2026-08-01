export default function Header() {
  return (
    <header className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-center">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-400">
          Dashboard
        </p>

        <h1 className="mt-2 text-3xl font-black md:text-5xl">
          The Isle Evrima
        </h1>

        <p className="mt-2 text-zinc-500">
          187gaming.com.tr sunucu kontrol merkezi
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded-xl border border-zinc-700 px-4 py-3 font-semibold text-zinc-300 transition hover:bg-zinc-800"
        >
          Logları Aç
        </button>

        <button
          type="button"
          className="rounded-xl bg-emerald-500 px-4 py-3 font-bold text-zinc-950 transition hover:bg-emerald-400"
        >
          Yeniden Başlat
        </button>
      </div>
    </header>
  );
}
