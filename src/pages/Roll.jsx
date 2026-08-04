import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Dices,
  History,
  Radio,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  getRollHistory,
  getRollState,
  getRollWheel,
  playRoll,
} from "../services/api";
import { useRealtimeChannel } from "../hooks/useRealtimeChannel";

const MAX_BET = 1000000;
const QUICK_AMOUNTS = [10000, 50000, 100000, MAX_BET];
const NUMBERS = Array.from({ length: 101 }, (_, index) => index);
const CELL_WIDTH = 46;
const CELL_GAP = 4;
const CELL_STRIDE = CELL_WIDTH + CELL_GAP;
const CYCLES = 7;

function formatCoins(value) {
  return Number(value ?? 0).toLocaleString("tr-TR");
}

function seedFrom(value) {
  return String(value ?? "187")
    .split("")
    .reduce(
      (total, character) =>
        (total * 31 + character.charCodeAt(0)) >>> 0,
      187,
    );
}

function shuffleNumbers(seedValue) {
  const values = [...NUMBERS];
  let state = seedFrom(seedValue) || 187;

  for (let index = values.length - 1; index > 0; index -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const target = state % (index + 1);
    [values[index], values[target]] = [values[target], values[index]];
  }

  return values;
}

function numberClasses(number) {
  if (number === 0 || number === 100) {
    return "from-yellow-300 via-amber-400 to-orange-600 text-zinc-950 shadow-[0_0_18px_rgba(251,191,36,.38)]";
  }

  if (number % 6 === 0) {
    return "from-fuchsia-500 via-violet-600 to-indigo-900 text-white shadow-[0_0_16px_rgba(168,85,247,.28)]";
  }

  if (number % 5 === 0) {
    return "from-sky-400 via-blue-600 to-blue-950 text-white shadow-[0_0_16px_rgba(59,130,246,.28)]";
  }

  if (number % 3 === 0) {
    return "from-lime-300 via-emerald-500 to-emerald-900 text-zinc-950 shadow-[0_0_16px_rgba(16,185,129,.28)]";
  }

  if (number % 2 === 0) {
    return "from-orange-300 via-orange-500 to-red-800 text-zinc-950 shadow-[0_0_16px_rgba(249,115,22,.28)]";
  }

  return "from-rose-400 via-red-600 to-red-950 text-white shadow-[0_0_16px_rgba(239,68,68,.28)]";
}

function resultTone(value) {
  if (value === 0 || value === 100) return "border-amber-400/40 bg-amber-500/15 text-amber-300";
  if (value % 6 === 0) return "border-violet-400/30 bg-violet-500/15 text-violet-300";
  if (value % 5 === 0) return "border-blue-400/30 bg-blue-500/15 text-blue-300";
  if (value % 3 === 0) return "border-emerald-400/30 bg-emerald-500/15 text-emerald-300";
  return "border-red-400/30 bg-red-500/15 text-red-300";
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1000);
    } catch {
      // Clipboard unavailable.
    }
  }

  return (
    <button type="button" onClick={copy} className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[.03] text-zinc-500 hover:text-emerald-300">
      {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
    </button>
  );
}

export default function Roll() {
  const [state, setState] = useState(null);
  const [history, setHistory] = useState([]);
  const [wheel, setWheel] = useState(null);
  const [amount, setAmount] = useState(10000);
  const [mode, setMode] = useState("under");
  const [target, setTarget] = useState(50);
  const [clientSeed, setClientSeed] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [countdownMs, setCountdownMs] = useState(0);
  const [wheelNumbers, setWheelNumbers] = useState(() => shuffleNumbers("187"));
  const [wheelOffset, setWheelOffset] = useState(0);
  const [wheelMotion, setWheelMotion] = useState(false);
  const [winFlash, setWinFlash] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const viewportRef = useRef(null);
  const snapshotAtRef = useRef(performance.now());
  const latestWheelRef = useRef(null);
  const animatedRoundRef = useRef("");
  const settledRoundRef = useRef("");

  const chance = mode === "under" ? target : 100 - target;
  const multiplier = useMemo(
    () => Math.floor((99 / Math.max(1, chance)) * 10000) / 10000,
    [chance],
  );
  const potentialWin = Math.floor(Number(amount || 0) * multiplier);
  const balance = Number(wheel?.balance ?? state?.balance ?? 0);

  const playTone = useCallback((won) => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = won ? "sine" : "sawtooth";
      oscillator.frequency.setValueAtTime(won ? 620 : 180, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(won ? 980 : 90, context.currentTime + 0.28);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.34);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.35);
    } catch {
      // Audio is optional.
    }
  }, [soundEnabled]);

  const animateRound = useCallback((snapshot) => {
    if (
      snapshot?.phase !== "spinning" ||
      snapshot.selectedNumber === null ||
      animatedRoundRef.current === snapshot.roundId
    ) return;

    animatedRoundRef.current = snapshot.roundId;
    const shuffled = shuffleNumbers(snapshot.serverSeedHash ?? snapshot.roundId);
    setWheelNumbers(shuffled);

    const selectedIndex = shuffled.indexOf(Number(snapshot.selectedNumber));
    const viewportWidth = viewportRef.current?.clientWidth ?? 700;
    const centerCorrection = viewportWidth / 2 - CELL_WIDTH / 2;
    const startIndex = 1 * NUMBERS.length + selectedIndex;
    const targetIndex = 5 * NUMBERS.length + selectedIndex;
    const startOffset = startIndex * CELL_STRIDE - centerCorrection;
    const targetOffset = targetIndex * CELL_STRIDE - centerCorrection;

    setWheelMotion(false);
    setWheelOffset(startOffset);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setWheelMotion(true);
        setWheelOffset(targetOffset);
      });
    });
  }, []);

  const mergeWheel = useCallback((snapshot, personalized = false) => {
    snapshotAtRef.current = performance.now();
    latestWheelRef.current = {
      ...(latestWheelRef.current ?? {}),
      ...snapshot,
      myBet: personalized
        ? snapshot.myBet
        : latestWheelRef.current?.myBet,
      balance: personalized
        ? snapshot.balance
        : latestWheelRef.current?.balance,
    };
    const merged = latestWheelRef.current;
    setWheel(merged);
    setCountdownMs(Number(merged.countdownMs ?? 0));
    animateRound(merged);

    if (
      merged.phase === "result" &&
      merged.myBet?.status === "settled" &&
      settledRoundRef.current !== merged.roundId
    ) {
      settledRoundRef.current = merged.roundId;
      const won = Boolean(merged.myBet.won);
      playTone(won);
      if (won) {
        setWinFlash(true);
        window.setTimeout(() => setWinFlash(false), 900);
        setMessage(`${formatCoins(merged.myBet.payout)} CC kazandın!`);
      } else {
        setMessage("Bu tur kazanamadın.");
      }
    }
  }, [animateRound, playTone]);

  const realtimeStatus = useRealtimeChannel({
    channel: "roll:public",
    event: "roll:wheel",
    onMessage: (snapshot) => mergeWheel(snapshot, false),
  });

  useEffect(() => {
    let active = true;
    let frameId;

    async function loadAll() {
      try {
        const [stateData, historyData, wheelData] = await Promise.all([
          getRollState(),
          getRollHistory(),
          getRollWheel(),
        ]);
        if (!active) return;
        setState(stateData);
        setHistory(historyData.rounds ?? []);
        mergeWheel(wheelData, true);
        setClientSeed((current) => current || stateData.clientSeed || "187-player");
        setErrorMessage("");
      } catch (error) {
        if (active) setErrorMessage(error.message);
      }
    }

    async function refreshPersonal() {
      try {
        const data = await getRollWheel();
        if (active) mergeWheel(data, true);
      } catch {
        // WebSocket remains primary.
      }
    }

    function animateCountdown(now) {
      const snapshot = latestWheelRef.current;
      if (snapshot) {
        const elapsed = now - snapshotAtRef.current;
        setCountdownMs(Math.max(0, Number(snapshot.countdownMs ?? 0) - elapsed));
      }
      frameId = requestAnimationFrame(animateCountdown);
    }

    loadAll();
    const personalTimer = window.setInterval(refreshPersonal, 1000);
    const historyTimer = window.setInterval(async () => {
      try {
        const data = await getRollHistory();
        if (active) setHistory(data.rounds ?? []);
      } catch {
        // Keep existing history.
      }
    }, 2500);
    frameId = requestAnimationFrame(animateCountdown);

    return () => {
      active = false;
      clearInterval(personalTimer);
      clearInterval(historyTimer);
      cancelAnimationFrame(frameId);
    };
  }, [mergeWheel]);

  async function handleBet() {
    const numericAmount = Number(amount);
    if (!Number.isInteger(numericAmount) || numericAmount < 1) {
      setErrorMessage("Bahis miktarı pozitif tam sayı olmalıdır.");
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setErrorMessage("");
      const result = await playRoll({
        amount: numericAmount,
        mode,
        target,
        clientSeed,
      });
      setWheel((current) => ({
        ...current,
        balance: result.balance,
        myBet: result.bet,
      }));
      setMessage("Bahis alındı. Çarkın dönmesini bekle.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const lastResult = Math.round(Number(
    wheel?.lastResult?.selectedNumber ?? history[0]?.result ?? 0,
  ));
  const recentResults = history.slice(0, 10).map((round) => Math.round(Number(round.result ?? 0)));
  const myBet = wheel?.myBet;

  return (
    <div className={`relative ${winFlash ? "after:pointer-events-none after:fixed after:inset-0 after:z-[100] after:bg-emerald-400/10 after:shadow-[inset_0_0_120px_rgba(16,185,129,.65)]" : ""}`}>
      <header className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.28em] text-emerald-400"><Dices size={14}/>187 Games</div>
          <h1 className="mt-1 text-3xl font-black text-white">Roll</h1>
          <p className="mt-1 text-xs text-zinc-500">Ortak 15 saniyelik tur, canlı bahisler ve doğrulanabilir sonuç.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setSoundEnabled((value) => !value)} className="rounded-xl border border-white/10 bg-white/[.03] p-2.5 text-zinc-400">{soundEnabled ? <Volume2 size={16}/> : <VolumeX size={16}/>}</button>
          <span className={`rounded-xl border px-3 py-2 text-[9px] font-black ${realtimeStatus === "connected" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" : "border-amber-500/20 bg-amber-500/10 text-amber-300"}`}><Radio size={12} className="mr-1 inline"/>{realtimeStatus === "connected" ? "WEBSOCKET CANLI" : "YEDEK BAĞLANTI"}</span>
          <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[.05] px-4 py-2"><p className="text-[8px] uppercase tracking-wider text-zinc-600">Bakiye</p><p className="font-black text-emerald-300">{formatCoins(balance)} CC</p></div>
        </div>
      </header>

      {message && <div className="mb-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 text-xs text-emerald-300">{message}</div>}
      {errorMessage && <div className="mb-3 rounded-xl border border-red-500/20 bg-red-500/5 px-4 py-2.5 text-xs text-red-300">{errorMessage}</div>}

      <section className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-3">
          <article className="overflow-hidden rounded-xl border border-white/5 bg-[#0d1418]">
            <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3 text-sm font-black text-white"><SlidersHorizontal size={16} className="text-emerald-400"/>Bahis Alanı</div>
            <div className="p-4">
              <div className="grid gap-3 md:grid-cols-[1fr_165px]">
                <label><span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-600">Bahis Miktarı</span><div className="flex rounded-xl border border-white/10 bg-black/25"><input type="number" min="1" max={MAX_BET} value={amount} onChange={(event) => setAmount(event.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-black text-white outline-none"/><span className="border-l border-white/5 px-3 py-2.5 text-xs font-black text-emerald-400">CC</span></div></label>
                <label><span className="mb-1.5 block text-[9px] font-bold uppercase tracking-wider text-zinc-600">Bahis Türü</span><div className="relative"><select value={mode} onChange={(event) => setMode(event.target.value)} className="w-full appearance-none rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs font-black text-zinc-200 outline-none"><option value="under">Altında</option><option value="over">Üstünde</option></select><ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600"/></div></label>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map((value) => <button key={value} type="button" onClick={() => setAmount(value)} className="rounded-lg border border-emerald-500/15 bg-emerald-500/[.05] px-2.5 py-1.5 text-[10px] font-black text-emerald-400">{value/1000}K</button>)}
                <button type="button" onClick={() => setAmount(Math.max(1, Math.floor(Number(amount)/2)))} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] font-black text-zinc-400">½</button>
                <button type="button" onClick={() => setAmount(Math.min(MAX_BET, Number(amount)*2))} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[10px] font-black text-zinc-400">×2</button>
                <button type="button" onClick={() => setAmount(Math.min(MAX_BET,balance))} className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-2.5 py-1.5 text-[10px] font-black text-amber-300">MAX</button>
              </div>

              <div className="mt-3 rounded-xl border border-white/5 bg-black/20 p-4">
                <div className="grid grid-cols-3 gap-3"><div><p className="text-[8px] uppercase tracking-wider text-zinc-600">Kazanma Şansı</p><p className="mt-1 text-xl font-black text-white">%{chance.toFixed(2)}</p></div><div><p className="text-[8px] uppercase tracking-wider text-zinc-600">Çarpan</p><p className="mt-1 text-xl font-black text-emerald-300">×{multiplier.toFixed(4)}</p></div><div><p className="text-[8px] uppercase tracking-wider text-zinc-600">Potansiyel</p><p className="mt-1 text-xl font-black text-emerald-300">{formatCoins(potentialWin)} CC</p></div></div>
                <div className="relative mt-4 h-10"><div className="absolute inset-x-0 top-4 h-1.5 rounded-full bg-red-500/80"><div className="h-full rounded-full bg-emerald-500" style={{width: mode === "under" ? `${target}%` : `${100-target}%`, marginLeft: mode === "under" ? 0 : `${target}%`}}/></div><input type="range" min="2" max="98" value={target} onChange={(event) => setTarget(Number(event.target.value))} className="absolute inset-0 w-full cursor-pointer opacity-0"/><span className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-emerald-400/40 bg-[#111a17] px-2 py-1 text-xs font-black text-emerald-300" style={{left:`${target}%`}}>{target}</span></div>
              </div>

              <div className="mt-3 overflow-hidden rounded-xl border border-amber-400/20 bg-[#050b09] p-3 shadow-[0_0_28px_rgba(245,158,11,.08)]">
                <div className="mb-2 flex items-center justify-between"><div><p className="text-[9px] font-black uppercase tracking-[.2em] text-amber-300">Canlı Yatay Çark</p><p className="text-[10px] text-zinc-600">Sabit çizgi altındaki sayı seçilir</p></div><div className="text-right"><p className="font-mono text-lg font-black tabular-nums text-white">{(countdownMs/1000).toFixed(1)}s</p><p className="text-[8px] uppercase text-zinc-600">{wheel?.phase === "betting" ? "Bahis" : wheel?.phase === "spinning" ? "Dönüyor" : "Sonuç"}</p></div></div>
                <div ref={viewportRef} className="relative h-[68px] overflow-hidden rounded-lg border border-white/5 bg-black/40">
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 z-30 w-[3px] -translate-x-1/2 bg-yellow-300 shadow-[0_0_22px_rgba(253,224,71,.95)]"/>
                  <div className="pointer-events-none absolute left-1/2 top-0 z-30 -translate-x-1/2 border-x-[7px] border-t-[9px] border-x-transparent border-t-yellow-300"/>
                  <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-20 bg-gradient-to-r from-[#050b09] to-transparent"/><div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-20 bg-gradient-to-l from-[#050b09] to-transparent"/>
                  <div className={`absolute left-0 top-2 flex gap-1 ${wheelMotion ? "transition-transform duration-[3200ms] ease-[cubic-bezier(.08,.72,.12,1)]" : ""}`} style={{transform:`translate3d(${-wheelOffset}px,0,0)`,willChange:"transform"}}>
                    {Array.from({length:CYCLES}).flatMap((_,cycle) => wheelNumbers.map((number) => <div key={`${cycle}-${number}`} className={`flex h-[52px] w-[46px] shrink-0 items-center justify-center rounded-md bg-gradient-to-b text-[12px] font-black ${numberClasses(number)}`}>{number}</div>))}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px]"><span className="text-zinc-600">{myBet ? `${formatCoins(myBet.amount)} CC · ${myBet.mode === "under" ? "Altında" : "Üstünde"} ${myBet.target}` : "Bu tur bahis yok"}</span><strong className={myBet?.status === "settled" ? myBet.won ? "text-emerald-300" : "text-red-300" : "text-amber-300"}>{myBet?.status === "settled" ? myBet.won ? `+${formatCoins(myBet.profit)} CC` : `-${formatCoins(myBet.amount)} CC` : myBet ? "Bahis alındı" : ""}</strong></div>
              </div>

              <button type="button" onClick={handleBet} disabled={busy || wheel?.phase !== "betting" || Boolean(myBet) || Number(amount)>balance || Number(amount)<1} className="mt-3 w-full rounded-xl bg-gradient-to-b from-emerald-300 to-emerald-600 px-4 py-3 text-xs font-black uppercase tracking-wider text-zinc-950 shadow-[0_10px_28px_rgba(16,185,129,.18)] disabled:opacity-40">{busy ? "Gönderiliyor..." : myBet ? "Bahis Alındı" : wheel?.phase === "betting" ? "Bahis Yap" : "Yeni Tur Bekleniyor"}</button>
            </div>
          </article>

          <section className="grid gap-3 lg:grid-cols-[180px_minmax(0,1fr)]">
            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><p className="text-[8px] font-black uppercase tracking-wider text-zinc-600">Son Atış</p><p className={`mt-2 text-4xl font-black ${lastResult % 3 === 0 ? "text-emerald-300" : "text-red-300"}`}>{lastResult}</p><p className="mt-1 truncate font-mono text-[8px] text-zinc-700">{wheel?.lastResult?.roundId ?? "Tur bekleniyor"}</p></article>
            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><p className="text-[8px] font-black uppercase tracking-wider text-zinc-600">Son 10 Sonuç</p><div className="mt-3 flex flex-wrap gap-2">{recentResults.map((value,index)=><span key={`${value}-${index}`} className={`min-w-10 rounded-lg border px-2.5 py-2 text-center text-xs font-black ${resultTone(value)}`}>{value}</span>)}</div></article>
          </section>

          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><div className="flex items-center gap-2 text-sm font-black text-white"><ShieldCheck size={16} className="text-emerald-400"/>Provably Fair</div><div className="mt-3 grid gap-2 md:grid-cols-2"><div className="rounded-lg border border-white/5 bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">Mevcut Server Seed Hash</p><div className="mt-1 flex gap-2"><code className="min-w-0 flex-1 break-all text-[9px] text-zinc-400">{wheel?.serverSeedHash ?? "—"}</code><CopyButton value={wheel?.serverSeedHash}/></div></div><div className="rounded-lg border border-white/5 bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">Açıklanan Server Seed</p><div className="mt-1 flex gap-2"><code className="min-w-0 flex-1 break-all text-[9px] text-zinc-400">{wheel?.revealedServerSeed ?? wheel?.lastResult?.serverSeed ?? "Tur sonunda açıklanır"}</code><CopyButton value={wheel?.revealedServerSeed ?? wheel?.lastResult?.serverSeed}/></div></div><div className="rounded-lg border border-white/5 bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">Tur ID</p><code className="mt-1 block text-[9px] text-zinc-400">{wheel?.roundId ?? "—"}</code></div><div className="rounded-lg border border-white/5 bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">HMAC Digest</p><code className="mt-1 block truncate text-[9px] text-zinc-400">{wheel?.digest ?? wheel?.lastResult?.digest ?? "Tur sonunda açıklanır"}</code></div></div></article>
        </div>

        <aside className="space-y-3">
          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><div className="flex items-center gap-2 text-sm font-black text-white"><Users size={16} className="text-emerald-400"/>Canlı Bahisler<span className="ml-auto rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] text-emerald-300">{wheel?.bets?.length ?? 0}</span></div><div className="mt-3 max-h-[330px] space-y-2 overflow-y-auto">{(wheel?.bets ?? []).map((bet)=><div key={bet.steamId} className="rounded-lg border border-white/5 bg-black/20 p-3"><div className="flex justify-between gap-2"><p className="truncate text-xs font-black text-zinc-300">{bet.playerName}</p><span className={`text-[9px] font-black ${bet.status === "settled" ? bet.won ? "text-emerald-300" : "text-red-300" : "text-amber-300"}`}>{bet.status === "settled" ? bet.won ? "KAZANDI" : "KAYBETTİ" : "BEKLİYOR"}</span></div><div className="mt-1 flex justify-between text-[9px] text-zinc-600"><span>{formatCoins(bet.amount)} CC</span><span>{bet.mode === "under" ? "<" : ">"} {bet.target}</span><span>×{Number(bet.multiplier).toFixed(2)}</span></div></div>)}{!wheel?.bets?.length && <p className="py-8 text-center text-xs text-zinc-600">Henüz bahis yok.</p>}</div></article>
          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><div className="flex items-center gap-2 text-sm font-black text-white"><Activity size={16} className="text-emerald-400"/>Tur İstatistikleri</div><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">Toplam Bahis</p><p className="mt-1 text-sm font-black text-white">{formatCoins((wheel?.bets ?? []).reduce((sum,bet)=>sum+Number(bet.amount),0))} CC</p></div><div className="rounded-lg bg-black/20 p-3"><p className="text-[8px] uppercase text-zinc-600">Oyuncu</p><p className="mt-1 text-sm font-black text-white">{wheel?.bets?.length ?? 0}</p></div></div></article>
          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-4"><div className="flex items-center gap-2 text-sm font-black text-white"><Trophy size={16} className="text-amber-400"/>Son Kazananlar</div><div className="mt-3 space-y-2">{history.filter((round)=>round.won).slice(0,5).map((round,index)=><div key={round.id} className="flex items-center gap-2 rounded-lg border border-white/5 bg-black/20 p-2.5"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-[10px] font-black text-amber-300">{index+1}</span><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-black text-zinc-300">{round.playerName}</span><span className="text-[8px] text-zinc-600">Sonuç {Math.round(Number(round.result))}</span></span><strong className="text-[10px] text-emerald-300">+{formatCoins(round.profit)}</strong></div>)}</div></article>
        </aside>
      </section>
    </div>
  );
}
