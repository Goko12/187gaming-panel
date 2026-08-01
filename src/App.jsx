export default function App() {
  return (
    <main className="min-h-screen bg-zinc-950 text-white">
      <section className="mx-auto flex min-h-screen max-w-7xl items-center px-6 py-16">
        <div className="w-full rounded-3xl border border-zinc-800 bg-zinc-900/70 p-8 shadow-2xl backdrop-blur md:p-14">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 font-black text-zinc-950">
              187
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-400">
                187 Gaming
              </p>
              <p className="text-sm text-zinc-500">
                The Isle Evrima
              </p>
            </div>
          </div>

          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Sunucu çevrimiçi
              </span>

              <h1 className="mt-6 max-w-3xl text-4xl font-black tracking-tight md:text-7xl">
                187 Gaming
                <span className="block text-emerald-400">
                  Yönetim Paneli
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-400">
                The Isle Evrima sunucunu, oyuncuları, logları ve sistem
                kaynaklarını tek bir panelden yönet.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <button className="rounded-xl bg-emerald-500 px-6 py-3 font-bold text-zinc-950 transition hover:bg-emerald-400">
                  Panele Gir
                </button>

                <button className="rounded-xl border border-zinc-700 px-6 py-3 font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800">
                  Sunucu Bilgileri
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-5">
                <p className="text-sm text-zinc-500">Harita</p>
                <p className="mt-2 text-2xl font-bold">Gateway</p>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-5">
                <p className="text-sm text-zinc-500">Oyuncular</p>
                <p className="mt-2 text-2xl font-bold">
                  0 <span className="text-zinc-600">/ 20</span>
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-5">
                <p className="text-sm text-zinc-500">Alan adı</p>
                <p className="mt-2 font-semibold text-emerald-400">
                  187gaming.com.tr
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
