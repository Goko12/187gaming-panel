const stats = [
  { label: "Sunucu Durumu", value: "Online", detail: "Gateway", accent: "text-emerald-400" },
  { label: "Oyuncular", value: "1 / 20", detail: "Aktif bağlantı", accent: "text-white" },
  { label: "CPU", value: "%12", detail: "Normal yük", accent: "text-sky-400" },
  { label: "RAM", value: "2.1 GB", detail: "12 GB toplam", accent: "text-violet-400" },
];

const logs = [
  "Oyuncu JUNOX sunucuya bağlandı.",
  "Gateway haritası başarıyla yüklendi.",
  "The Isle sunucusu çevrimiçi.",
];

function SidebarItem({ label, active = false }) {
  return (
    <button
      className={`w-full rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
        active
          ? "bg-emerald-500 text-zinc-950"
          : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="grid min-h-screen lg:grid-cols-[260px_1fr]">
        <aside className="border-r border-zinc-800 bg-zinc-900/70 p-5">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 font-black text-zinc-950">
              187
            </div>

            <div>
              <p className="font-black tracking-wide">187 Gaming</p>
              <p className="text-xs text-zinc-500">Control Panel</p>
            </div>
          </div>

          <nav className="space-y-2">
            <SidebarItem label="Dashboard" active />
            <SidebarItem label="Oyuncular" />
            <SidebarItem label="Sunucu Yönetimi" />
            <SidebarItem label="Loglar" />
            <SidebarItem label="Ayarlar" />
          </nav>

          <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              Sunucu
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="font-semibold">Online</span>
            </div>
          </div>
        </aside>

        <main className="p-6 md:p-10">
          <header className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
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

            <div className="flex gap-3">
              <button className="rounded-xl border border-zinc-700 px-4 py-3 font-semibold text-zinc-300 hover:bg-zinc-800">
                Logları Aç
              </button>
              <button className="rounded-xl bg-emerald-500 px-4 py-3 font-bold text-zinc-950 hover:bg-emerald-400">
                Yeniden Başlat
              </button>
            </div>
          </header>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5"
              >
                <p className="text-sm text-zinc-500">{stat.label}</p>
                <p className={`mt-3 text-3xl font-black ${stat.accent}`}>
                  {stat.value}
                </p>
                <p className="mt-2 text-sm text-zinc-500">{stat.detail}</p>
              </article>
            ))}
          </section>

          <section className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-sm text-zinc-500">Sunucu Kaynakları</p>
                  <h2 className="text-xl font-bold">Sistem Durumu</h2>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-400">
                  Stabil
                </span>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>CPU</span>
                    <span className="text-zinc-400">%12</span>
                  </div>
                  <div className="h-3 rounded-full bg-zinc-800">
                    <div className="h-3 w-[12%] rounded-full bg-sky-400" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>RAM</span>
                    <span className="text-zinc-400">2.1 / 12 GB</span>
                  </div>
                  <div className="h-3 rounded-full bg-zinc-800">
                    <div className="h-3 w-[18%] rounded-full bg-violet-400" />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span>Disk</span>
                    <span className="text-zinc-400">%34</span>
                  </div>
                  <div className="h-3 rounded-full bg-zinc-800">
                    <div className="h-3 w-[34%] rounded-full bg-amber-400" />
                  </div>
                </div>
              </div>
            </article>

            <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
              <p className="text-sm text-zinc-500">Son Aktiviteler</p>
              <h2 className="mb-5 text-xl font-bold">Canlı Loglar</h2>

              <div className="space-y-4">
                {logs.map((log, index) => (
                  <div
                    key={log}
                    className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4"
                  >
                    <p className="text-xs text-zinc-600">03:4{index + 4}</p>
                    <p className="mt-1 text-sm text-zinc-300">{log}</p>
                  </div>
                ))}
              </div>
            </article>
          </section>
        </main>
      </div>
    </div>
  );
}