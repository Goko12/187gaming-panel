import { useEffect, useMemo, useState } from "react";
import { addAdmin, getAdmins, getLiveStatistics, removeAdmin } from "../services/api";

const clampPercent = (value) => Math.max(0, Math.min(Math.round((Number(value) || 0) * (Number(value) <= 1 ? 100 : 1)), 100));

const actions = [
  { id: "teleport", label: "Teleport", icon: "⌖" },
  { id: "body", label: "Body Drop", icon: "♟" },
  { id: "food", label: "Food Drop", icon: "◆" },
  { id: "heal", label: "İyileştir", icon: "+" },
  { id: "message", label: "Mesaj", icon: "✉" },
  { id: "kick", label: "Kick", icon: "↪", danger: true },
  { id: "ban", label: "Ban", icon: "⊘", danger: true },
];

function Metric({ label, value, icon, color }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px]">
        <span className="flex items-center gap-1.5 font-semibold text-zinc-500"><span style={{ color }}>{icon}</span>{label}</span>
        <span className="font-black text-zinc-300">%{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/5"><div className="h-full rounded-full transition-all" style={{ width: `${value}%`, background: color }} /></div>
    </div>
  );
}

function PlayerCard({ player, adminInfo, busySteamId, onAddAdmin, onRemoveAdmin, onAction }) {
  const growth = player.growthPercent ?? clampPercent(player.growth);
  const health = clampPercent(player.health);
  const stamina = clampPercent(player.stamina);
  const hunger = clampPercent(player.hunger);
  const thirst = clampPercent(player.thirst);
  const isAdmin = Boolean(adminInfo);
  const isProtected = Boolean(adminInfo?.protected);
  const isBusy = busySteamId === player.steamId;
  const gender = player.gender === "Male" ? "Erkek" : player.gender === "Female" ? "Dişi" : player.gender || "Bilinmiyor";

  return (
    <article className="overflow-hidden rounded-xl border border-white/5 bg-[#111116] shadow-[0_18px_50px_rgba(0,0,0,.2)]">
      <div className="border-b border-white/5 bg-gradient-to-r from-emerald-500/[.08] to-transparent p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[9px] font-black uppercase tracking-[.22em] text-emerald-400">Oyuncu</span>
              {isAdmin && <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[8px] font-black uppercase text-amber-300">{isProtected ? "Korumalı Admin" : "Admin"}</span>}
            </div>
            <h2 className="mt-1.5 truncate text-xl font-black">{player.name}</h2>
            <p className="mt-0.5 truncate text-[10px] text-zinc-600">{player.steamId}</p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/10 text-lg">🦖</div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-white/5 bg-black/20 p-2.5"><p className="text-[9px] uppercase tracking-wider text-zinc-700">Dinozor</p><p className="mt-1 truncate text-xs font-black">{player.dinosaur || "Bilinmiyor"}</p><p className="mt-1 truncate font-mono text-[8px] text-zinc-700">{player.dinosaurId || "ID bekleniyor"}</p></div>
          <div className="rounded-lg border border-white/5 bg-black/20 p-2.5"><p className="text-[9px] uppercase tracking-wider text-zinc-700">Cinsiyet</p><p className="mt-1 text-xs font-black">{gender}</p></div>
          <div className="rounded-lg border border-white/5 bg-black/20 p-2.5"><p className="text-[9px] uppercase tracking-wider text-zinc-700">Büyüme</p><p className="mt-1 text-xs font-black text-lime-400">%{growth}</p></div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Metric label="Health" value={health} icon="♥" color="#ef4444" />
          <Metric label="Stamina" value={stamina} icon="ϟ" color="#eab308" />
          <Metric label="Hunger" value={hunger} icon="◔" color="#f97316" />
          <Metric label="Thirst" value={thirst} icon="●" color="#3b82f6" />
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-lg border border-white/5 bg-black/20 p-2.5 text-center">
          {[["X", player.location?.x ?? player.x], ["Y", player.location?.y ?? player.y], ["Z", player.location?.z ?? player.z]].map(([label, value]) => (
            <div key={label}><p className="text-[8px] font-bold text-zinc-700">{label}</p><p className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">{Number(value ?? 0).toFixed(0)}</p></div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/5 bg-black/20 p-2.5 text-[10px]"><div><p className="text-zinc-700">Oturum</p><p className="font-black text-zinc-300">{Math.floor(Number(player.sessionSeconds ?? 0) / 60)} dk</p></div><div><p className="text-zinc-700">Son görülme</p><p className="font-black text-zinc-300">{player.lastSeenAt ? new Date(player.lastSeenAt).toLocaleTimeString("tr-TR") : "—"}</p></div></div>

        <div className="flex flex-wrap gap-1.5">
          {actions.map((item) => (
            <button key={item.id} title={item.label} onClick={() => onAction(item, player)} className={`flex h-8 min-w-8 items-center justify-center rounded-full border px-2 text-[11px] font-black transition hover:-translate-y-0.5 ${item.danger ? "border-red-500/20 bg-red-500/[.06] text-red-400 hover:bg-red-500/15" : "border-white/10 bg-white/[.03] text-zinc-400 hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-300"}`}>
              {item.icon}
            </button>
          ))}
        </div>

        <div>
          {!isAdmin && <button disabled={isBusy} onClick={() => onAddAdmin(player.steamId)} className="rounded-lg bg-emerald-500 px-3 py-2 text-[11px] font-black text-zinc-950 disabled:opacity-50">{isBusy ? "İşleniyor..." : "Admin Yap"}</button>}
          {isAdmin && !isProtected && <button disabled={isBusy} onClick={() => onRemoveAdmin(player.steamId)} className="rounded-lg bg-red-500 px-3 py-2 text-[11px] font-black disabled:opacity-50">{isBusy ? "İşleniyor..." : "Adminliği Kaldır"}</button>}
          {isProtected && <span className="inline-flex rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[10px] font-bold text-amber-300">Bu admin kaldırılamaz</span>}
        </div>
      </div>
    </article>
  );
}

export default function Players() {
  const [players, setPlayers] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busySteamId, setBusySteamId] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const adminMap = useMemo(() => new Map(admins.map((admin) => [admin.steamId, admin])), [admins]);

  async function loadData() {
    try {
      const [playersData, adminsData] = await Promise.all([getLiveStatistics(), getAdmins()]);
      setPlayers(playersData.players ?? []);
      setAdmins(adminsData.admins ?? []);
      setErrorMessage("");
    } catch (error) { setErrorMessage(error.message); } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); const id = setInterval(loadData, 3000); return () => clearInterval(id); }, []);

  function handleAction(item, player) {
    setMessage(`${player.name} için “${item.label}” arayüzü hazır. RCON komutu sonraki aşamada bağlanacak.`);
  }

  async function handleAddAdmin(steamId) {
    if (!window.confirm(`${steamId} admin yapılsın mı?`)) return;
    try { setBusySteamId(steamId); await addAdmin(steamId); await loadData(); setMessage("Admin eklendi. Sunucuyu yeniden başlat."); } catch (e) { setErrorMessage(e.message); } finally { setBusySteamId(""); }
  }

  async function handleRemoveAdmin(steamId) {
    if (!window.confirm(`${steamId} adminliği kaldırılsın mı?`)) return;
    try { setBusySteamId(steamId); await removeAdmin(steamId); await loadData(); setMessage("Adminlik kaldırıldı. Sunucuyu yeniden başlat."); } catch (e) { setErrorMessage(e.message); } finally { setBusySteamId(""); }
  }

  return (
    <div>
      <header className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div><p className="text-[10px] font-black uppercase tracking-[.28em] text-emerald-400">Oyuncu Yönetimi</p><h1 className="mt-1 text-2xl font-black md:text-3xl">Oyuncular</h1><p className="mt-1 text-xs text-zinc-600">Canlı karakter istatistikleri ve hızlı yönetim işlemleri.</p></div>
        <div className="flex gap-2"><div className="rounded-xl border border-white/5 bg-[#111116] px-4 py-2.5"><p className="text-[8px] uppercase tracking-wider text-zinc-700">Oyuncular</p><p className="text-xl font-black text-emerald-400">{players.length}</p></div><div className="rounded-xl border border-white/5 bg-[#111116] px-4 py-2.5"><p className="text-[8px] uppercase tracking-wider text-zinc-700">Adminler</p><p className="text-xl font-black text-amber-300">{admins.length}</p></div></div>
      </header>
      {message && <div className="mb-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[.06] p-3 text-xs text-emerald-300">{message}</div>}
      {errorMessage && <div className="mb-3 rounded-xl border border-red-500/15 bg-red-500/[.06] p-3 text-xs text-red-300">{errorMessage}</div>}
      {loading ? <div className="rounded-xl border border-white/5 bg-[#111116] p-8 text-center text-xs text-zinc-600">Oyuncular yükleniyor...</div> : players.length === 0 ? <div className="rounded-xl border border-dashed border-white/10 bg-[#111116] p-12 text-center"><div className="text-3xl">🦕</div><h2 className="mt-3 text-base font-black">Çevrimiçi oyuncu yok</h2><p className="mt-1 text-xs text-zinc-600">Bir oyuncu bağlandığında burada görünecek.</p></div> : <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{players.map((player) => <PlayerCard key={player.steamId} player={player} adminInfo={adminMap.get(player.steamId)} busySteamId={busySteamId} onAddAdmin={handleAddAdmin} onRemoveAdmin={handleRemoveAdmin} onAction={handleAction} />)}</section>}
    </div>
  );
}
