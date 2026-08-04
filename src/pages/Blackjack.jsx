import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CircleDollarSign,
  Coins,
  History,
  LockKeyhole,
  Plus,
  RefreshCw,
  ShieldCheck,
  Spade,
} from "lucide-react";
import {
  getBlackjackState,
  playBlackjackAction,
  startBlackjack,
} from "../services/api";

const QUICK_AMOUNTS = [100, 500, 1000, 5000];
const DEFAULT_MAX_BET = 1000000;
const SUIT_SYMBOLS = {
  hearts: "♥",
  diamonds: "♦",
  clubs: "♣",
  spades: "♠",
};

function formatCoins(value) {
  return Number(value ?? 0).toLocaleString("tr-TR");
}

function PlayingCard({ card, index }) {
  if (card?.hidden) {
    return (
      <div
        className="flex h-[118px] w-[82px] shrink-0 items-center justify-center rounded-xl border-2 border-emerald-300/40 bg-[repeating-linear-gradient(135deg,#07130f_0px,#07130f_7px,#0f5132_7px,#0f5132_10px)] shadow-xl shadow-black/30"
        aria-label="Kapalı kart"
      >
        <div className="flex h-16 w-12 items-center justify-center rounded-lg border border-emerald-300/30 bg-black/35 text-xl font-black text-emerald-300">
          187
        </div>
      </div>
    );
  }

  const symbol = SUIT_SYMBOLS[card?.suit] ?? "♠";
  const red = ["hearts", "diamonds"].includes(card?.suit);

  return (
    <div
      className="relative h-[118px] w-[82px] shrink-0 rounded-xl border border-zinc-300 bg-gradient-to-br from-white via-zinc-100 to-zinc-300 p-2 shadow-xl shadow-black/30"
      style={{ transform: `rotate(${index % 2 === 0 ? -1.5 : 1.5}deg)` }}
    >
      <div className={`text-left font-black leading-none ${red ? "text-red-600" : "text-zinc-950"}`}>
        <div className="text-xl">{card?.rank}</div>
        <div className="mt-1 text-base">{symbol}</div>
      </div>
      <div className={`absolute inset-0 flex items-center justify-center text-4xl ${red ? "text-red-600" : "text-zinc-950"}`}>
        {symbol}
      </div>
      <div className={`absolute bottom-2 right-2 rotate-180 text-left font-black leading-none ${red ? "text-red-600" : "text-zinc-950"}`}>
        <div className="text-xl">{card?.rank}</div>
        <div className="mt-1 text-base">{symbol}</div>
      </div>
    </div>
  );
}

function Hand({ title, value, cards = [], muted = false }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/60">
          {title}
        </p>
        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-black ${muted ? "border-white/10 bg-black/20 text-white/45" : "border-amber-300/30 bg-amber-300/10 text-amber-200"}`}>
          {value}
        </span>
      </div>
      <div className="flex min-h-[122px] flex-wrap items-center gap-2">
        {cards.map((card, index) => (
          <PlayingCard key={`${card?.rank ?? "hidden"}-${card?.suit ?? "card"}-${index}`} card={card} index={index} />
        ))}
      </div>
    </div>
  );
}

function resultClasses(result) {
  if (["win", "blackjack"].includes(result)) {
    return "border-emerald-300/35 bg-emerald-300/10 text-emerald-200";
  }
  if (result === "push") {
    return "border-amber-300/35 bg-amber-300/10 text-amber-200";
  }
  return "border-red-400/30 bg-red-500/10 text-red-200";
}

function resultLabel(result) {
  if (result === "blackjack") return "BLACKJACK";
  if (result === "win") return "KAZANDIN";
  if (result === "push") return "BERABERE";
  return "KAYBETTİN";
}

export default function Blackjack() {
  const [game, setGame] = useState(null);
  const [history, setHistory] = useState([]);
  const [rules, setRules] = useState(null);
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState(500);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadState = useCallback(async ({ preserveSettled = false } = {}) => {
    try {
      const data = await getBlackjackState();
      setBalance(Number(data.balance ?? 0));
      setHistory(data.history ?? []);
      setRules(data.rules ?? null);
      setGame((current) => (
        preserveSettled && current?.status === "settled"
          ? current
          : data.game ?? null
      ));
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadState();
    const timer = window.setInterval(
      () => loadState({ preserveSettled: true }),
      5000,
    );
    return () => window.clearInterval(timer);
  }, [loadState]);

  async function beginGame() {
    const numericAmount = Number(amount);
    const minBet = Number(rules?.minBet ?? 10);
    const maxBet = Number(rules?.maxBet ?? DEFAULT_MAX_BET);

    if (
      !Number.isInteger(numericAmount) ||
      numericAmount < minBet ||
      numericAmount > maxBet
    ) {
      setError(`Bahis ${minBet} ile ${maxBet} CC arasında tam sayı olmalıdır.`);
      return;
    }

    try {
      setBusy(true);
      setError("");
      const data = await startBlackjack(numericAmount);
      setGame(data.game);
      setBalance(Number(data.balance ?? 0));
      if (data.game?.status === "settled") {
        await loadState({ preserveSettled: true });
      }
    } catch (startError) {
      setError(startError.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(action) {
    try {
      setBusy(true);
      setError("");
      const data = await playBlackjackAction(action);
      setGame(data.game);
      setBalance(Number(data.balance ?? 0));
      if (data.game?.status === "settled") {
        await loadState({ preserveSettled: true });
      }
    } catch (actionError) {
      setError(actionError.message);
    } finally {
      setBusy(false);
    }
  }

  const active = game?.status === "active";
  const settled = game?.status === "settled";
  const potentialBlackjack = useMemo(
    () => Math.floor(Number(amount || 0) * 2.5),
    [amount],
  );

  return (
    <div className="space-y-4">
      <header className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.28em] text-emerald-400">
            <Spade size={14} /> 187 Games
          </div>
          <h1 className="mt-1 text-3xl font-black text-white">Blackjack</h1>
          <p className="mt-1 text-xs text-zinc-500">
            Krupiyeyi geç, 21'i aşma. Yalnızca site içi 187 Coin kullanılır.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-sky-500/20 bg-sky-500/10 px-3 py-2 text-[9px] font-black text-sky-300">
            <ShieldCheck size={12} className="mr-1 inline" /> SUNUCU TARAFI DESTE
          </span>
          <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[.05] px-4 py-2">
            <p className="text-[8px] uppercase tracking-wider text-zinc-600">Bakiye</p>
            <p className="font-black text-emerald-300">{formatCoins(balance)} CC</p>
          </div>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/[.06] px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <article className="relative overflow-hidden rounded-3xl border border-emerald-300/15 bg-[#063b27] shadow-2xl shadow-black/30">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(52,211,153,.16),transparent_48%),repeating-linear-gradient(45deg,rgba(255,255,255,.012)_0px,rgba(255,255,255,.012)_1px,transparent_1px,transparent_7px)]" />
          <div className="relative border-b border-white/10 bg-black/15 px-5 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-black text-emerald-100">
                <LockKeyhole size={15} className="text-emerald-300" /> 187 BLACKJACK MASASI
              </div>
              <span className="text-[9px] font-black uppercase tracking-wider text-white/40">
                Krupiye 17'de durur
              </span>
            </div>
          </div>

          <div className="relative min-h-[535px] p-5 md:p-7">
            {loading ? (
              <div className="flex min-h-[470px] items-center justify-center text-xs text-emerald-100/45">
                Masa hazırlanıyor...
              </div>
            ) : game ? (
              <div className="space-y-12">
                <Hand
                  title="Krupiye"
                  value={active ? `${game.dealerValue} + ?` : game.dealerValue}
                  cards={game.dealerHand}
                  muted={active}
                />
                <div className="h-px bg-gradient-to-r from-transparent via-emerald-100/20 to-transparent" />
                <Hand title="Senin Elin" value={game.playerValue} cards={game.playerHand} />
              </div>
            ) : (
              <div className="flex min-h-[470px] flex-col items-center justify-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border border-amber-300/30 bg-amber-300/10 text-4xl text-amber-200 shadow-[0_0_45px_rgba(251,191,36,.12)]">
                  ♠
                </div>
                <h2 className="mt-5 text-2xl font-black text-white">Masa hazır</h2>
                <p className="mt-2 max-w-sm text-xs leading-5 text-emerald-100/45">
                  Bahsini belirle ve kartları dağıt. Blackjack 3:2 öder; beraberlikte bahsin iade edilir.
                </p>
              </div>
            )}

            {settled && (
              <div className={`absolute inset-x-5 top-1/2 z-20 -translate-y-1/2 rounded-2xl border p-4 text-center shadow-2xl backdrop-blur-xl md:inset-x-16 ${resultClasses(game.result)}`}>
                <p className="text-[10px] font-black uppercase tracking-[.26em]">{resultLabel(game.result)}</p>
                <p className="mt-1 text-lg font-black">{game.message}</p>
                <p className="mt-1 text-xs opacity-75">
                  {game.payout > 0 ? `${formatCoins(game.payout)} CC ödeme` : `${formatCoins(game.amount)} CC bahis`}
                </p>
              </div>
            )}
          </div>

          <div className="relative border-t border-white/10 bg-black/20 p-4">
            {active ? (
              <div className="grid gap-2 sm:grid-cols-3">
                <button type="button" disabled={busy || !game.canHit} onClick={() => handleAction("hit")} className="rounded-xl bg-emerald-300 px-4 py-3 text-xs font-black uppercase text-zinc-950 disabled:opacity-40">
                  Kart Çek
                </button>
                <button type="button" disabled={busy || !game.canStand} onClick={() => handleAction("stand")} className="rounded-xl border border-white/15 bg-white/[.06] px-4 py-3 text-xs font-black uppercase text-white disabled:opacity-40">
                  Dur
                </button>
                <button type="button" disabled={busy || !game.canDouble || Number(game.amount) > balance} onClick={() => handleAction("double")} className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-xs font-black uppercase text-amber-200 disabled:opacity-30">
                  İkiye Katla
                </button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-wider text-white/45">Bahis Miktarı</label>
                  <div className="mt-1.5 flex rounded-xl border border-white/15 bg-black/25">
                    <input type="number" min={rules?.minBet ?? 10} max={rules?.maxBet ?? DEFAULT_MAX_BET} value={amount} onChange={(event) => setAmount(event.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-black text-white outline-none" />
                    <span className="border-l border-white/10 px-3 py-2.5 text-xs font-black text-emerald-300">CC</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_AMOUNTS.map((value) => (
                      <button key={value} type="button" onClick={() => setAmount(value)} className="rounded-lg border border-white/10 bg-white/[.04] px-2.5 py-1.5 text-[10px] font-black text-emerald-100/70">
                        {value >= 1000 ? `${value / 1000}K` : value}
                      </button>
                    ))}
                    <button type="button" onClick={() => setAmount(Math.min(Number(rules?.maxBet ?? DEFAULT_MAX_BET), balance))} className="rounded-lg border border-amber-300/20 bg-amber-300/10 px-2.5 py-1.5 text-[10px] font-black text-amber-200">MAX</button>
                  </div>
                </div>
                <button type="button" onClick={beginGame} disabled={busy || Number(amount) > balance || Number(amount) < Number(rules?.minBet ?? 10)} className="self-end rounded-xl bg-gradient-to-b from-amber-200 to-amber-500 px-7 py-3 text-xs font-black uppercase tracking-wider text-zinc-950 shadow-[0_12px_30px_rgba(245,158,11,.18)] disabled:opacity-40">
                  {busy ? "Dağıtılıyor..." : settled ? "Yeni El" : "Kartları Dağıt"}
                </button>
              </div>
            )}
          </div>
        </article>

        <aside className="space-y-4">
          <article className="rounded-2xl border border-white/5 bg-[#0d1418] p-4">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <CircleDollarSign size={16} className="text-amber-300" /> Oyun Özeti
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                <p className="text-[8px] uppercase tracking-wider text-zinc-600">Blackjack Ödemesi</p>
                <p className="mt-1 text-lg font-black text-amber-300">{rules?.blackjackPayout ?? "3:2"}</p>
              </div>
              <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                <p className="text-[8px] uppercase tracking-wider text-zinc-600">Potansiyel</p>
                <p className="mt-1 text-lg font-black text-emerald-300">{formatCoins(potentialBlackjack)} CC</p>
              </div>
            </div>
            <div className="mt-3 rounded-xl border border-emerald-500/15 bg-emerald-500/[.05] p-3 text-[10px] leading-5 text-emerald-100/60">
              <Coins size={14} className="mr-1 inline text-emerald-300" />
              Bu oyun yalnızca sanal 187 Coin kullanır. Gerçek para, para yatırma veya para çekme bulunmaz.
            </div>
          </article>

          <article className="rounded-2xl border border-white/5 bg-[#0d1418] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-black text-white">
                <History size={16} className="text-emerald-400" /> Son Eller
              </div>
              <button type="button" onClick={() => loadState({ preserveSettled: true })} className="rounded-lg border border-white/10 p-1.5 text-zinc-500 hover:text-white" aria-label="Geçmişi yenile">
                <RefreshCw size={13} />
              </button>
            </div>
            <div className="mt-3 space-y-2">
              {history.length === 0 && (
                <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-[10px] text-zinc-700">Henüz tamamlanan el yok.</p>
              )}
              {history.slice(0, 8).map((item) => (
                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 px-3 py-2.5">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-black ${resultClasses(item.result)}`}>
                    {item.playerValue}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[10px] font-black text-zinc-300">{resultLabel(item.result)}</p>
                    <p className="text-[9px] text-zinc-600">{formatCoins(item.amount)} CC bahis</p>
                  </div>
                  <strong className={`text-[10px] ${item.profit >= 0 ? "text-emerald-300" : "text-red-300"}`}>
                    {item.profit > 0 ? "+" : ""}{formatCoins(item.profit)} CC
                  </strong>
                </div>
              ))}
            </div>
          </article>

          <div className="flex items-start gap-2 rounded-xl border border-sky-500/15 bg-sky-500/[.05] p-3 text-[10px] leading-5 text-sky-200/55">
            <Plus size={14} className="mt-0.5 shrink-0 text-sky-300" />
            İkiye katlama yalnızca ilk iki kartta kullanılabilir ve bir karttan sonra otomatik olarak durulur.
          </div>
        </aside>
      </section>
    </div>
  );
}
