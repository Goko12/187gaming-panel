import Header from "../components/Header";
import LogPanel from "../components/LogPanel";
import ProgressBar from "../components/ProgressBar";
import StatCard from "../components/StatCard";

const stats = [
  {
    label: "Sunucu Durumu",
    value: "Online",
    detail: "Gateway",
    accent: "text-emerald-400",
  },
  {
    label: "Oyuncular",
    value: "1 / 20",
    detail: "Aktif bağlantı",
    accent: "text-white",
  },
  {
    label: "CPU",
    value: "%12",
    detail: "Normal yük",
    accent: "text-sky-400",
  },
];

const logs = [
  {
    time: "03:44",
    type: "Oyuncu",
    message: "JUNOX sunucuya bağlandı.",
  },
  {
    time: "03:45",
    type: "Harita",
    message: "Gateway haritası başarıyla yüklendi.",
  },
  {
    time: "03:46",
    type: "Sistem",
    message: "The Isle sunucusu çevrimiçi.",
  },
];

export default function Dashboard({ status, apiError }) {
  const ramUsedGB = status?.system?.ramUsedGB ?? 0;
  const ramTotalGB = status?.system?.ramTotalGB ?? 0;
  const ramPercent = status?.system?.ramPercent ?? 0;

  const apiStatusText = apiError
    ? "API Bağlantısı Yok"
    : status
      ? "API Bağlı"
      : "Kontrol ediliyor...";

  return (
    <>
      <Header />

      <p
        className={`mb-6 text-sm font-semibold ${
          apiError ? "text-red-400" : "text-emerald-400"
        }`}
      >
        {apiStatusText}
      </p>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard
            key={stat.label}
            {...stat}
          />
        ))}

        <StatCard
          label="RAM"
          value={`${ramUsedGB} GB`}
          detail={`${ramTotalGB} GB toplam`}
          accent={apiError ? "text-red-400" : "text-violet-400"}
        />
      </section>

      <section className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <article className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6">
          <div className="mb-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-zinc-500">
                Sunucu Kaynakları
              </p>

              <h2 className="text-xl font-bold">
                Sistem Durumu
              </h2>
            </div>

            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm text-emerald-400">
              Stabil
            </span>
          </div>

          <div className="space-y-6">
            <ProgressBar
              label="CPU"
              value={12}
              description="%12"
              barClassName="bg-sky-400"
            />

            <ProgressBar
              label="RAM"
              value={ramPercent}
              description={`${ramUsedGB} / ${ramTotalGB} GB`}
              barClassName="bg-violet-400"
            />

            <ProgressBar
              label="Disk"
              value={34}
              description="%34"
              barClassName="bg-amber-400"
            />
          </div>
        </article>

        <LogPanel logs={logs} />
      </section>
    </>
  );
}