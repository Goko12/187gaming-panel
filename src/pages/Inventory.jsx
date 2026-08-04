import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Boxes,
  Clock3,
  Dna,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  deleteDinoInventoryItem,
  getDinoInventory,
  getLivePlayers,
  parkCurrentDinosaur,
  requestDinoRestore,
} from "../services/api";

function percentValue(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(
      100,
      Math.round(number <= 1 ? number * 100 : number),
    ),
  );
}

function Metric({ label, value, color }) {
  const percent = percentValue(value);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-[10px]">
        <span className="font-semibold text-zinc-500">
          {label}
        </span>
        <span className="font-black text-zinc-300">
          %{percent}
        </span>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: `${percent}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) {
    return "—";
  }

  return new Date(value).toLocaleString("tr-TR");
}

function DinoCard({
  item,
  busyId,
  onDelete,
  onRestore,
}) {
  return (
    <article className="overflow-hidden rounded-2xl border border-white/5 bg-[#111116]">
      <div className="border-b border-white/5 bg-gradient-to-r from-emerald-500/10 to-transparent p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-emerald-400">
              Park edilmiş dinozor
            </p>
            <h2 className="mt-1 truncate text-xl font-black text-white">
              {item.dinosaur || "Bilinmiyor"}
            </h2>
            <p className="mt-1 truncate text-xs text-zinc-500">
              {item.playerName || item.steamId}
            </p>

            <span
              className={`mt-2 inline-flex rounded-full border px-2 py-1 text-[9px] font-bold uppercase ${
                item.parkStatus === "parked"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : item.parkStatus === "needs-review"
                    ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
                    : "border-sky-500/20 bg-sky-500/10 text-sky-300"
              }`}
            >
              {item.parkStatus === "parked"
                ? "Park edildi"
                : item.parkStatus === "needs-review"
                  ? "İnceleme gerekli"
                  : "İşleniyor"}
            </span>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-xl">
            🦖
          </div>
        </div>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border border-white/5 bg-black/20 p-3">
            <p className="text-[9px] uppercase tracking-wider text-zinc-600">
              Growth
            </p>
            <p className="mt-1 font-black text-emerald-300">
              %{percentValue(item.growth)}
            </p>
          </div>

          <div className="rounded-xl border border-white/5 bg-black/20 p-3">
            <p className="text-[9px] uppercase tracking-wider text-zinc-600">
              Cinsiyet
            </p>
            <p className="mt-1 font-black text-zinc-200">
              {item.gender === "Male"
                ? "Erkek"
                : item.gender === "Female"
                  ? "Dişi"
                  : item.gender || "Bilinmiyor"}
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/5 bg-black/20 p-3">
          <Metric label="Health" value={item.health} color="#ef4444" />
          <Metric label="Stamina" value={item.stamina} color="#eab308" />
          <Metric label="Hunger" value={item.hunger} color="#f97316" />
          <Metric label="Thirst" value={item.thirst} color="#3b82f6" />
        </div>

        <div className="rounded-xl border border-white/5 bg-black/20 p-3">
          <div className="flex items-center gap-2 text-[10px] text-zinc-500">
            <Clock3 size={13} />
            Park tarihi
          </div>
          <p className="mt-1 text-xs font-semibold text-zinc-300">
            {formatDate(item.parkedAt)}
          </p>

          <p className="mt-2 break-all font-mono text-[9px] text-zinc-600">
            {item.id}
          </p>
        </div>

        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button
            type="button"
            disabled={busyId === item.id}
            onClick={() => onRestore(item)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs font-bold text-amber-300 transition hover:border-amber-400/45 disabled:opacity-40"
          >
            <UploadCloud size={15} />
            Oyuna çağır
          </button>

          <button
            type="button"
            disabled={busyId === item.id}
            onClick={() => onDelete(item)}
            title="Envanterden sil"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/5 text-red-300 transition hover:border-red-500/45 hover:bg-red-500/10 disabled:opacity-40"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Inventory({ user }) {
  const [items, setItems] = useState([]);
  const [livePlayers, setLivePlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const currentPlayer = useMemo(
    () =>
      livePlayers.find(
        (player) =>
          String(player.steamId) === String(user?.steamId),
      ) ?? null,
    [livePlayers, user?.steamId],
  );

  async function loadData() {
    try {
      const [inventoryData, playersData] = await Promise.all([
        getDinoInventory(),
        getLivePlayers(),
      ]);

      setItems(inventoryData.items ?? []);
      setLivePlayers(playersData.players ?? []);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    const intervalId = window.setInterval(loadData, 3000);

    return () => window.clearInterval(intervalId);
  }, []);

  async function handlePark() {
    if (!currentPlayer) {
      setErrorMessage(
        "Park etmek için Steam hesabınla oyunda çevrimiçi olmalısın.",
      );
      return;
    }

    const confirmed = window.confirm(
      `${currentPlayer.dinosaur || "Dinozor"} envantere kaydedilip oyundaki aktif dinozor /kill ile öldürülsün mü?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setBusyId("park");
      setMessage("");
      setErrorMessage("");

      const result = await parkCurrentDinosaur();
      await loadData();

      setMessage(result.message);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `${item.dinosaur || "Bu dinozor"} envanterden kalıcı olarak silinsin mi?`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setBusyId(item.id);
      setMessage("");
      setErrorMessage("");

      await deleteDinoInventoryItem(item.id);
      await loadData();
      setMessage("Dinozor envanterden silindi.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusyId("");
    }
  }

  async function handleRestore(item) {
    try {
      setBusyId(item.id);
      setMessage("");
      setErrorMessage("");

      const result = await requestDinoRestore(item.id);
      setMessage(result.message);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <header className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
            Dino garajı
          </p>
          <h1 className="mt-1.5 text-3xl font-black text-white md:text-4xl">
            Dinozor Envanteri
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-zinc-500">
            Aktif dinozorunu güvenli biçimde park et, SQL geçmişini izle ve doğrulanmış adaptörle yeniden oyuna çağır.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 transition hover:border-emerald-500/40"
        >
          <RefreshCw size={15} />
          Yenile
        </button>
      </header>

      {message && (
        <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-300">
          {message}
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-300">
          {errorMessage}
        </div>
      )}

      <section className="mb-5 grid gap-4 lg:grid-cols-[1fr_340px]">
        <article className="rounded-2xl border border-white/5 bg-[#111116] p-5">
          <div className="flex items-center gap-2">
            <Archive size={17} className="text-emerald-400" />
            <h2 className="font-black text-white">
              Aktif dinozor
            </h2>
          </div>

          {currentPlayer ? (
            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <p className="text-2xl font-black text-white">
                  {currentPlayer.dinosaur || "Bilinmiyor"}
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  {currentPlayer.name} · Growth %
                  {percentValue(currentPlayer.growth)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    ["Health", currentPlayer.health],
                    ["Stamina", currentPlayer.stamina],
                    ["Hunger", currentPlayer.hunger],
                    ["Thirst", currentPlayer.thirst],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-white/5 bg-black/20 p-3"
                    >
                      <p className="text-[9px] uppercase text-zinc-600">
                        {label}
                      </p>
                      <p className="mt-1 font-black text-zinc-200">
                        %{percentValue(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={busyId === "park"}
                onClick={handlePark}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
              >
                <Archive size={17} />
                {busyId === "park"
                  ? "Kaydediliyor..."
                  : "Park Et ve Dinozoru Öldür"}
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-white/10 bg-black/20 p-6 text-center">
              <Dna size={28} className="mx-auto text-zinc-700" />
              <p className="mt-3 font-bold text-zinc-300">
                Oyunda aktif dinozor bulunamadı
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Steam hesabınla sunucuya bağlandığında burada görünür.
              </p>
            </div>
          )}
        </article>

        <aside className="rounded-2xl border border-amber-500/15 bg-amber-500/[.04] p-5">
          <div className="flex items-center gap-2 text-amber-300">
            <ShieldAlert size={17} />
            <h2 className="font-black">
              Güvenli park sistemi
            </h2>
          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Park işlemi önce dinozorun canlı RCON verilerini güvenli biçimde kaydeder,
            ardından sunucuya save ve /kill komutlarını gönderir.
          </p>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Ölüm doğrulanamazsa kayıt silinmez; “inceleme gerekli” durumunda tutulur.
            “Oyuna çağır” SQLCipher yazma yöntemi doğrulanana kadar kilitlidir.
          </p>
        </aside>
      </section>

      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Boxes size={17} className="text-emerald-400" />
          <h2 className="font-black text-white">
            Park edilmiş dinozorlar
          </h2>
        </div>

        <span className="rounded-full border border-white/5 bg-white/[.03] px-2.5 py-1 text-[10px] font-bold text-zinc-500">
          {items.length} kayıt
        </span>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-white/5 bg-[#111116] p-8 text-center text-sm text-zinc-500">
          Envanter yükleniyor...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#111116] p-10 text-center">
          <Boxes size={34} className="mx-auto text-zinc-700" />
          <h2 className="mt-3 font-black text-zinc-300">
            Envanter boş
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Aktif dinozorunu park ettiğinde burada görünecek.
          </p>
        </div>
      ) : (
        <section className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {items.map((item) => (
            <DinoCard
              key={item.id}
              item={item}
              busyId={busyId}
              onDelete={handleDelete}
              onRestore={handleRestore}
            />
          ))}
        </section>
      )}
    </div>
  );
}
