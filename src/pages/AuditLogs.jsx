import {
  RefreshCw,
  Search,
  ShieldAlert,
} from "lucide-react";
import {
  useEffect,
  useState,
} from "react";
import { getAuditLogs } from "../services/api";

function formatDate(value) {
  return new Date(value).toLocaleString("tr-TR");
}

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({
    category: "",
    actorSteamId: "",
    action: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      const result = await getAuditLogs(filters);
      setLogs(result.logs ?? []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 10000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="space-y-5">
      <header>
        <p className="text-[10px] font-black uppercase tracking-[.24em] text-emerald-400">
          V5.5 · Audit
        </p>
        <h1 className="mt-1 text-2xl font-black">İşlem ve Güvenlik Logları</h1>
        <p className="mt-1 text-xs text-zinc-600">
          Girişler, yetki değişiklikleri, ekonomi, oyun ve dinozor işlemlerini görüntüle.
        </p>
      </header>

      <div className="grid gap-3 rounded-2xl border border-white/5 bg-[#101114] p-4 md:grid-cols-4">
        <input
          placeholder="Kategori (auth, access...)"
          value={filters.category}
          onChange={(e) => setFilters({...filters, category: e.target.value})}
          className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-zinc-200 outline-none"
        />
        <input
          placeholder="İşlemi yapan Steam64 ID"
          value={filters.actorSteamId}
          onChange={(e) => setFilters({...filters, actorSteamId: e.target.value})}
          className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 font-mono text-xs text-zinc-200 outline-none"
        />
        <input
          placeholder="Aksiyon ara"
          value={filters.action}
          onChange={(e) => setFilters({...filters, action: e.target.value})}
          className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-zinc-200 outline-none"
        />
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black text-zinc-950"
        >
          <Search size={15} />
          Filtrele / Yenile
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[.06] px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <article className="overflow-hidden rounded-2xl border border-white/5 bg-[#101114]">
        <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldAlert size={17} className="text-emerald-400" />
            <h2 className="text-sm font-black">Audit Kayıtları</h2>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-zinc-600">
            {loading && <RefreshCw size={13} className="animate-spin" />}
            {logs.length} kayıt
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead className="bg-black/20 text-[9px] uppercase tracking-wider text-zinc-600">
              <tr>
                <th className="px-4 py-3">Tarih</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3">Aksiyon</th>
                <th className="px-4 py-3">Yapan</th>
                <th className="px-4 py-3">Hedef</th>
                <th className="px-4 py-3">Detay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-white/[.02]">
                  <td className="whitespace-nowrap px-4 py-3 text-zinc-500">
                    {formatDate(log.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-emerald-500/15 bg-emerald-500/[.06] px-2 py-1 text-[9px] font-black text-emerald-300">
                      {log.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-black text-zinc-200">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-zinc-500">
                    {log.actorSteamId ?? "SYSTEM"}
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-zinc-500">
                    {log.targetSteamId ?? "—"}
                  </td>
                  <td className="max-w-md px-4 py-3">
                    <pre className="whitespace-pre-wrap break-words font-mono text-[9px] leading-4 text-zinc-600">
                      {JSON.stringify(log.payload, null, 2)}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
