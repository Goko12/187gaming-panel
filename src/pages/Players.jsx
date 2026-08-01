import { useEffect, useState } from "react";
import { getPlayers } from "../services/api";

function PlayerCard({ player }) {
  const growthPercent = Math.max(
    0,
    Math.min(Number(player.growthPercent) || 0, 100),
  );

  const genderText =
    player.gender === "Male"
      ? "Erkek"
      : player.gender === "Female"
        ? "Dişi"
        : player.gender || "Bilinmiyor";

  return (
    <article className="group overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/70 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/40 hover:shadow-2xl hover:shadow-emerald-950/20">
      <div className="border-b border-zinc-800 bg-gradient-to-r from-emerald-500/10 to-transparent p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
              Oyuncu
            </p>

            <h2 className="mt-2 truncate text-2xl font-black text-white">
              {player.name}
            </h2>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-xl">
            🦖
          </div>
        </div>
      </div>

      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
            <p className="text-xs text-zinc-500">Dinozor</p>
            <p className="mt-1 truncate font-bold text-zinc-100">
              {player.dinosaur || "Bilinmiyor"}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
            <p className="text-xs text-zinc-500">Cinsiyet</p>
            <p className="mt-1 font-bold text-zinc-100">
              {genderText}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-zinc-300">
              Büyüme
            </p>

            <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-sm font-bold text-emerald-400">
              %{growthPercent}
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-700"
              style={{ width: `${growthPercent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3">
          <p className="text-xs text-zinc-500">Steam64 ID</p>
          <p className="mt-1 break-all font-mono text-sm text-zinc-300">
            {player.steamId}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function Players() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadPlayers() {
      try {
        const data = await getPlayers();

        if (!active) {
          return;
        }

        setPlayers(data.players ?? []);
        setErrorMessage("");
      } catch (error) {
        console.error("Oyuncu listesi alınamadı:", error);

        if (active) {
          setErrorMessage("Oyuncu listesi alınamadı.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadPlayers();

    const intervalId = setInterval(loadPlayers, 10000);

    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, []);

  return (
    <div>
      <header className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-emerald-400">
            Oyuncu yönetimi
          </p>

          <h1 className="mt-2 text-3xl font-black md:text-5xl">
            Oyuncular
          </h1>

          <p className="mt-2 max-w-2xl text-zinc-500">
            The Isle günlüklerinde son görülen oyuncular ve karakter
            bilgileri.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
            Listelenen
          </p>

          <p className="mt-1 text-3xl font-black text-emerald-400">
            {players.length}
          </p>
        </div>
      </header>

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
        <span className="text-lg">⚠️</span>

        <div>
          <p className="font-semibold text-amber-300">
            Log tabanlı oyuncu listesi
          </p>

          <p className="mt-1 text-sm leading-6 text-zinc-400">
            Bu liste oyuncuların son görülen kayıtlarını gösterir. Oyuncunun
            hâlâ çevrimiçi olduğunu kesin olarak doğrulamaz.
          </p>
        </div>
      </div>

      {loading && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-emerald-400" />
          <p className="mt-4 text-zinc-400">
            Oyuncular yükleniyor...
          </p>
        </div>
      )}

      {!loading && errorMessage && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <p className="font-bold text-red-400">
            {errorMessage}
          </p>

          <p className="mt-2 text-sm text-zinc-500">
            API ve Vite pencerelerinin açık olduğunu kontrol et.
          </p>
        </div>
      )}

      {!loading && !errorMessage && players.length === 0 && (
        <div className="rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 p-10 text-center">
          <div className="text-4xl">🦕</div>

          <h2 className="mt-4 text-xl font-bold">
            Oyuncu kaydı bulunamadı
          </h2>

          <p className="mt-2 text-zinc-500">
            TheIsle.log dosyasında eşleşen bir oyuncu kaydı henüz yok.
          </p>
        </div>
      )}

      {!loading && !errorMessage && players.length > 0 && (
        <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {players.map((player) => (
            <PlayerCard
              key={player.steamId}
              player={player}
            />
          ))}
        </section>
      )}
    </div>
  );
}