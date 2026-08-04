import { useEffect, useState } from "react";
import Header from "../components/Header";
import LogPanel from "../components/LogPanel";
import ProgressBar from "../components/ProgressBar";
import StatCard from "../components/StatCard";
import { getLivePlayers } from "../services/api";

const logs = [
  { time: "03:44", type: "Oyuncu", message: "Oyuncu listesi RCON üzerinden güncellendi." },
  { time: "03:45", type: "Harita", message: "Gateway canlı haritası hazır." },
  { time: "03:46", type: "Sistem", message: "The Isle sunucusu çevrimiçi." },
];

export default function Dashboard({ status, apiError }) {
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadPlayers() {
      try {
        const data = await getLivePlayers();
        if (active) setPlayers(data.players ?? []);
      } catch { /* status banner handles connection state */ }
    }
    loadPlayers();
    const id = setInterval(loadPlayers, 5000);
    return () => { active = false; clearInterval(id); };
  }, []);

  const system = status?.system ?? {};
  const server = status?.server ?? {};
  const cpu = system.cpuPercent ?? 0;
  const ram = system.ramPercent ?? 0;
  const disk = system.diskPercent ?? 0;

  return (
    <>
      <Header />
      <div className={`mb-4 inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[10px] font-bold ${apiError ? "border-red-500/20 bg-red-500/10 text-red-400" : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {apiError ? "API BAĞLANTISI YOK" : status ? "API BAĞLI" : "KONTROL EDİLİYOR"}
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sunucu" value={server.online ? "Online" : "Offline"} detail="Gateway" accent="text-emerald-400" icon="●" />
        <StatCard label="Oyuncular" value={`${players.length} / 20`} detail="Canlı bağlantı" icon="◉" />
        <StatCard label="CPU" value={`%${cpu}`} detail="Anlık işlemci yükü" accent="text-sky-400" icon="⌁" />
        <StatCard label="RAM" value={`${system.ramUsedGB ?? 0} GB`} detail={`${system.ramTotalGB ?? 0} GB toplam`} accent="text-violet-400" icon="▣" />
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-[1.25fr_.75fr]">
        <article className="rounded-xl border border-white/5 bg-[#111116] p-4">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">Sunucu Kaynakları</p>
              <h2 className="mt-1 text-base font-black">Sistem Durumu</h2>
            </div>
            <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[9px] font-bold text-emerald-400">STABİL</span>
          </div>
          <div className="space-y-5">
            <ProgressBar label="CPU" value={cpu} description={`%${cpu}`} barClassName="bg-sky-400" />
            <ProgressBar label="RAM" value={ram} description={`${system.ramUsedGB ?? 0} / ${system.ramTotalGB ?? 0} GB`} barClassName="bg-violet-400" />
            <ProgressBar label="Disk" value={disk} description={`%${disk}`} barClassName="bg-amber-400" />
          </div>
        </article>
        <LogPanel logs={logs} />
      </section>
    </>
  );
}
