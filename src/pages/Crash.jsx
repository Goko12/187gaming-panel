import { useEffect, useMemo, useRef, useState } from "react";
import { useRealtimeChannel } from "../hooks/useRealtimeChannel";
import {
  Activity,
  Check,
  CircleDollarSign,
  Clock3,
  Copy,
  History,
  Rocket,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import {
  cashoutCrash,
  getCrashState,
  placeCrashBet,
} from "../services/api";

const MAX_BET = 1000000;

function formatCoins(value) {
  return Number(value ?? 0).toLocaleString("tr-TR");
}

function multiplierTone(value, busted) {
  if (busted) return "text-red-400";
  if (value >= 10) return "text-fuchsia-300";
  if (value >= 2) return "text-emerald-300";
  return "text-sky-300";
}

function shortHash(value) {
  if (!value) return "—";
  if (value.length <= 30) return value;
  return `${value.slice(0, 18)}...${value.slice(-10)}`;
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1000);
    } catch {
      // Tarayıcı clipboard izni vermediyse sessizce geç.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[.03] text-zinc-500 transition hover:border-emerald-500/30 hover:text-emerald-300"
      title="Kopyala"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
    </button>
  );
}

export default function Crash() {
  const [state, setState] = useState(null);
  const [balance, setBalance] = useState(0);
  const [amount, setAmount] = useState(1000);
  const [autoCashoutEnabled, setAutoCashoutEnabled] =
    useState(true);
  const [autoCashout, setAutoCashout] = useState("2.00");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [connected, setConnected] = useState(false);
  const [viewerSteamId, setViewerSteamId] = useState("");
  const [displayMultiplier, setDisplayMultiplier] = useState(1);
  const [displayCountdownMs, setDisplayCountdownMs] = useState(0);
  const [graphPoints, setGraphPoints] = useState([
    { x: 0, y: 1 },
  ]);

  const latestStateRef = useRef(null);
  const snapshotReceivedAtRef = useRef(performance.now());

  const realtimeStatus = useRealtimeChannel({
    channel: "crash:public",
    event: "crash:state",
    onMessage: (snapshot) => {
      latestStateRef.current = {
        ...(latestStateRef.current ?? {}),
        ...snapshot,
        viewerSteamId:
          latestStateRef.current?.viewerSteamId ??
          viewerSteamId,
      };

      snapshotReceivedAtRef.current =
        performance.now();

      setState((current) => ({
        ...current,
        ...snapshot,
        viewerSteamId:
          current?.viewerSteamId ??
          viewerSteamId,
      }));

      if (snapshot.phase === "waiting") {
        setDisplayCountdownMs(
          Math.max(
            0,
            Number(snapshot.countdownMs ?? 0),
          ),
        );
      }
    },
  });

  useEffect(() => {
    let active = true;
    let animationFrameId;
    let lastPointAt = 0;

    function applySnapshot(snapshot) {
      if (!active) return;

      const mergedSnapshot = {
        ...(latestStateRef.current ?? {}),
        ...snapshot,
        viewerSteamId:
          snapshot.viewerSteamId ??
          latestStateRef.current?.viewerSteamId ??
          viewerSteamId,
      };

      latestStateRef.current = mergedSnapshot;
      snapshotReceivedAtRef.current = performance.now();
      setState(mergedSnapshot);

      if (snapshot.viewerSteamId) {
        setViewerSteamId(
          String(snapshot.viewerSteamId),
        );
      }

      if (snapshot.balance !== undefined) {
        setBalance(snapshot.balance ?? 0);
      }

      if (snapshot.phase === "waiting") {
        setDisplayCountdownMs(
          Math.max(0, Number(snapshot.countdownMs ?? 0)),
        );
        setDisplayMultiplier(1);
        setGraphPoints([{ x: 0, y: 1 }]);
      }

      if (snapshot.phase === "busted") {
        setDisplayMultiplier(
          Number(snapshot.crashPoint ?? snapshot.multiplier ?? 1),
        );
      }
    }

    async function loadSnapshot() {
      try {
        const data = await getCrashState();
        applySnapshot(data);
        setConnected(true);
      } catch {
        setConnected(false);
      }
    }

    loadSnapshot();

    const source = new EventSource(
      "/api/games/crash/stream",
      { withCredentials: true },
    );

    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);

    source.onmessage = (event) => {
      try {
        applySnapshot(JSON.parse(event.data));
      } catch {
        // Geçersiz SSE mesajı yok sayılır.
      }
    };

    const pollingTimer = window.setInterval(
      loadSnapshot,
      500,
    );

    function animate(now) {
      const snapshot = latestStateRef.current;
      const localDelta =
        now - snapshotReceivedAtRef.current;

      if (snapshot?.phase === "waiting") {
        setDisplayCountdownMs(
          Math.max(
            0,
            Number(snapshot.countdownMs ?? 0) -
              localDelta,
          ),
        );
      }

      if (snapshot?.phase === "running") {
        const estimatedElapsed =
          Number(snapshot.elapsedMs ?? 0) +
          localDelta;

        const seconds =
          Math.max(0, estimatedElapsed) / 1000;

        const estimated =
          Math.floor(
            Math.exp(0.085 * seconds) * 100,
          ) / 100;

        const nextMultiplier = Math.max(
          Number(snapshot.multiplier ?? 1),
          estimated,
        );

        setDisplayMultiplier(nextMultiplier);

        if (now - lastPointAt >= 75) {
          lastPointAt = now;

          setGraphPoints((current) => [
            ...current,
            {
              x: estimatedElapsed,
              y: nextMultiplier,
            },
          ].slice(-220));
        }
      }

      animationFrameId =
        window.requestAnimationFrame(animate);
    }

    animationFrameId =
      window.requestAnimationFrame(animate);

    return () => {
      active = false;
      source.close();
      window.clearInterval(pollingTimer);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const myBet = useMemo(
    () =>
      state?.bets?.find(
        (bet) =>
          String(bet.steamId) ===
          String(
            state?.viewerSteamId ||
              viewerSteamId,
          ),
      ) ?? null,
    [state, viewerSteamId],
  );

  const currentMultiplier =
    state?.phase === "running"
      ? displayMultiplier
      : Number(
          state?.phase === "busted"
            ? state?.crashPoint
            : state?.multiplier ?? 1,
        );

  const countdownSeconds =
    displayCountdownMs / 1000;

  const normalizedBetStatus = String(
    myBet?.status ?? "",
  ).toLowerCase();

  const hasActiveBet =
    Boolean(myBet) &&
    normalizedBetStatus === "active";

  const hasCashedOutBet =
    Boolean(myBet) &&
    normalizedBetStatus === "cashed-out";

  const activeBetAmount = Number(
    myBet?.amount ?? 0,
  );

  const livePotentialPayout =
    state?.phase === "running" &&
    hasActiveBet
      ? Math.floor(
          activeBetAmount *
            currentMultiplier,
        )
      : hasCashedOutBet
        ? Number(myBet?.payout ?? 0)
        : 0;

  const livePotentialProfit =
    state?.phase === "running" &&
    hasActiveBet
      ? Math.max(
          0,
          livePotentialPayout -
            activeBetAmount,
        )
      : hasCashedOutBet
        ? Math.max(
            0,
            Number(myBet?.payout ?? 0) -
              activeBetAmount,
          )
        : 0;

  const displayedPayoutMultiplier =
    hasCashedOutBet
      ? Number(
          myBet?.cashoutMultiplier ?? 1,
        )
      : hasActiveBet
        ? currentMultiplier
        : 1;

  const graphPath = useMemo(() => {
    if (graphPoints.length < 2) {
      return "M 0 330 L 1000 330";
    }

    const maxX = Math.max(
      1000,
      graphPoints[graphPoints.length - 1].x,
    );

    const maxY = Math.max(
      1.5,
      ...graphPoints.map((point) => point.y),
    );

    return graphPoints
      .map((point, index) => {
        const x = (point.x / maxX) * 1000;

        const normalized =
          Math.log(Math.max(1, point.y)) /
          Math.log(Math.max(1.01, maxY));

        const y =
          330 -
          Math.min(1, normalized) * 270;

        return `${
          index === 0 ? "M" : "L"
        } ${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(" ");
  }, [graphPoints]);

  async function handleBet() {
    try {
      setBusy(true);
      setMessage("");
      setErrorMessage("");

      const result = await placeCrashBet({
        amount: Number(amount),
        autoCashout: autoCashoutEnabled
          ? Number(autoCashout)
          : null,
      });

      setBalance(result.balance);
      setMessage("Bahsin bu tur için kabul edildi.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCashout() {
    try {
      setBusy(true);
      setMessage("");
      setErrorMessage("");

      const result = await cashoutCrash();

      setBalance(result.balance);

      setState((current) => ({
        ...current,
        bets: (current?.bets ?? []).map(
          (bet) =>
            String(bet.steamId) ===
            String(
              current?.viewerSteamId ||
                viewerSteamId,
            )
              ? {
                  ...bet,
                  ...result.bet,
                  status: "cashed-out",
                }
              : bet,
        ),
      }));

      setMessage(
        `${result.bet.cashoutMultiplier.toFixed(
          2,
        )}x seviyesinde ${formatCoins(
          result.bet.payout,
        )} CC aldın.`,
      );
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const phaseText =
    state?.phase === "waiting"
      ? "Bahis yapmak için kalan süre"
      : state?.phase === "running"
        ? "Bahisler kapandı"
        : state?.phase === "busted"
          ? `${Number(state.crashPoint).toFixed(
              2,
            )}x seviyesinde patladı`
          : "Oyun hazırlanıyor";

  const recentWinners = useMemo(
    () =>
      (state?.history ?? [])
        .flatMap((round) =>
          (round.bets ?? [])
            .filter(
              (bet) =>
                bet.status === "cashed-out" ||
                bet.payout > 0,
            )
            .map((bet) => ({
              ...bet,
              roundId: round.id,
            })),
        )
        .slice(0, 5),
    [state],
  );

  return (
    <div>
      <header className="mb-2 flex flex-col justify-between gap-2 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
            <Rocket size={15} />
            187 Games
          </div>

          <h1 className="mt-0.5 text-xl font-black text-white md:text-2xl">
            Crash
          </h1>

          <p className="mt-0.5 max-w-2xl text-[11px] text-zinc-500">
            Bahis yap, çarpanı izle ve patlamadan önce
            kazancını al. Tüm hesaplamalar backend
            tarafından yapılır.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`rounded-xl border px-4 py-2 text-[10px] font-black ${
              connected
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/20 bg-red-500/10 text-red-300"
            }`}
          >
            {connected || realtimeStatus === "connected"
              ? "● CANLI"
              : "● BAĞLANTI YOK"}
          </span>

          <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[.045] px-4 py-2">
            <p className="text-[9px] uppercase tracking-wider text-zinc-600">
              Bakiye
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 font-black text-emerald-300">
              <CircleDollarSign size={15} />
              {formatCoins(balance)} CC
            </p>
          </div>
        </div>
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

      <section className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="space-y-2.5">
          <section className="grid gap-2 md:grid-cols-[190px_minmax(0,1fr)]">
            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
                <Clock3 size={15} />
                Tur Geri Sayımı
              </div>

              <p className="mt-1.5 font-mono text-3xl font-black tabular-nums text-emerald-300">
                {state?.phase === "waiting"
                  ? countdownSeconds.toFixed(1)
                  : "00.0"}
              </p>

              <p className="mt-2 text-xs text-zinc-500">
                {state?.phase === "waiting"
                  ? "Bahis yapmak için kalan süre"
                  : state?.phase === "running"
                    ? "Tur başladı"
                    : "Yeni tur hazırlanıyor"}
              </p>
            </article>

            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
              <div className="space-y-2.5">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                    Mevcut Tur Hash
                  </p>

                  <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-white/5 bg-black/20 px-3 py-2">
                    <code className="min-w-0 flex-1 truncate text-[10px] text-zinc-400">
                      {shortHash(state?.serverSeedHash)}
                    </code>
                    <CopyButton value={state?.serverSeedHash} />
                  </div>
                </div>

                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                    Açıklanan Server Seed
                  </p>

                  <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-white/5 bg-black/20 px-3 py-2">
                    <code className="min-w-0 flex-1 truncate text-[10px] text-zinc-400">
                      {shortHash(state?.revealedServerSeed)}
                    </code>
                    <CopyButton
                      value={state?.revealedServerSeed}
                    />
                  </div>
                </div>
              </div>
            </article>
          </section>

          <article className="relative overflow-hidden rounded-xl border border-white/5 bg-[#081116] p-2.5">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_75%,rgba(16,185,129,.14),transparent_48%)]" />

            <div className="relative h-[235px] overflow-hidden rounded-lg border border-white/5 bg-black/20">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] bg-[size:55px_42px]" />

              <svg
                viewBox="0 0 1000 360"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
              >
                <defs>
                  <linearGradient
                    id="crashLine"
                    x1="0"
                    y1="1"
                    x2="1"
                    y2="0"
                  >
                    <stop offset="0" stopColor="#10b981" />
                    <stop offset="1" stopColor="#4ade80" />
                  </linearGradient>
                </defs>

                <path
                  d={`${graphPath} L 1000 360 L 0 360 Z`}
                  fill={
                    state?.phase === "busted"
                      ? "rgba(239,68,68,.08)"
                      : "rgba(16,185,129,.12)"
                  }
                />

                <path
                  d={graphPath}
                  fill="none"
                  stroke={
                    state?.phase === "busted"
                      ? "#ef4444"
                      : "url(#crashLine)"
                  }
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p
                  className={`text-7xl font-black tracking-tight drop-shadow-[0_0_30px_rgba(16,185,129,.25)] md:text-8xl ${multiplierTone(
                    currentMultiplier,
                    state?.phase === "busted",
                  )}`}
                >
                  {currentMultiplier.toFixed(2)}x
                </p>

                <p className="mt-2 text-xs font-black uppercase tracking-[0.28em] text-zinc-500">
                  {phaseText}
                </p>
              </div>
            </div>
          </article>

          <section className="grid gap-2 lg:grid-cols-[1fr_1fr_205px]">
            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
              <p className="text-[9px] font-black uppercase tracking-wider text-zinc-600">
                Bahis Miktarı
              </p>

              <div className="mt-2 flex overflow-hidden rounded-xl border border-white/10 bg-black/20">
                <span className="flex items-center px-3 text-amber-300">
                  <CircleDollarSign size={16} />
                </span>

                <input
                  type="number"
                  min="1"
                  max={MAX_BET}
                  value={amount}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                  className="min-w-0 flex-1 bg-transparent px-1 py-3 text-lg font-black text-white outline-none"
                />
              </div>

              <div className="mt-2 grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAmount(100)}
                  className="rounded-lg bg-white/[.04] px-2 py-2 text-[10px] font-bold text-zinc-500"
                >
                  MIN
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAmount(
                      Math.max(
                        1,
                        Math.floor(Number(amount) / 2),
                      ),
                    )
                  }
                  className="rounded-lg bg-white/[.04] px-2 py-2 text-[10px] font-bold text-zinc-500"
                >
                  ½
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAmount(
                      Math.min(
                        MAX_BET,
                        Number(amount) * 2,
                      ),
                    )
                  }
                  className="rounded-lg bg-white/[.04] px-2 py-2 text-[10px] font-bold text-zinc-500"
                >
                  2X
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAmount(
                      Math.min(MAX_BET, balance),
                    )
                  }
                  className="rounded-lg bg-white/[.04] px-2 py-2 text-[10px] font-bold text-zinc-500"
                >
                  MAX
                </button>
              </div>

              <p className="mt-3 text-[10px] font-bold text-emerald-400">
                BAKİYE: {formatCoins(balance)} CC
              </p>
            </article>

            <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
              <div className="flex items-center justify-between">
                <p className="text-[9px] font-black uppercase tracking-wider text-zinc-600">
                  Otomatik Cash Out
                </p>

                <button
                  type="button"
                  onClick={() =>
                    setAutoCashoutEnabled(
                      (current) => !current,
                    )
                  }
                  aria-pressed={autoCashoutEnabled}
                  className={`relative h-7 w-13 rounded-full border transition ${
                    autoCashoutEnabled
                      ? "border-emerald-400/40 bg-emerald-500"
                      : "border-white/10 bg-zinc-800"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5.5 w-5.5 rounded-full bg-white shadow transition-all ${
                      autoCashoutEnabled
                        ? "left-6.5"
                        : "left-0.5"
                    }`}
                  />
                </button>
              </div>

              <input
                type="number"
                min="1.01"
                max="1000"
                step="0.01"
                disabled={!autoCashoutEnabled}
                value={autoCashout}
                onChange={(event) =>
                  setAutoCashout(event.target.value)
                }
                className="mt-3 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-lg font-black text-white outline-none disabled:cursor-not-allowed disabled:opacity-35"
              />

              <input
                type="range"
                min="1.1"
                max="10"
                step="0.1"
                disabled={!autoCashoutEnabled}
                value={Math.min(
                  10,
                  Math.max(1.1, Number(autoCashout) || 2),
                )}
                onChange={(event) =>
                  setAutoCashout(
                    Number(event.target.value).toFixed(2),
                  )
                }
                className="mt-4 w-full accent-emerald-500 disabled:opacity-35"
              />

              <div className="mt-2 flex justify-between text-[9px] font-bold text-zinc-600">
                <span>1.10x</span>
                <span>2.00x</span>
                <span>5.00x</span>
                <span>10.00x</span>
              </div>
            </article>

            <article className="rounded-xl border border-emerald-500/15 bg-emerald-500/[.04] p-3">
              <p className="text-[9px] font-black uppercase tracking-wider text-zinc-600">
                {hasCashedOutBet
                  ? "Alınan Kazanç"
                  : "Anlık Kazanç"}
              </p>

              <p className="mt-1.5 text-xl font-black tabular-nums text-emerald-300">
                {formatCoins(livePotentialPayout)} CC
              </p>

              <span className="mt-2 inline-flex rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2 py-1 text-[10px] font-black text-emerald-300">
                {displayedPayoutMultiplier.toFixed(2)}x
              </span>

              <p className="mt-3 text-[10px] text-zinc-500">
                {hasActiveBet || hasCashedOutBet ? (
                  <>
                    Net kâr:{" "}
                    <strong className="text-emerald-400">
                      +{formatCoins(
                        livePotentialProfit,
                      )} CC
                    </strong>
                  </>
                ) : (
                  "Aktif bahis bulunmuyor"
                )}
              </p>
            </article>
          </section>

          <section className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleBet}
              disabled={
                busy ||
                state?.phase !== "waiting" ||
                Boolean(myBet)
              }
              className="rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-zinc-950 shadow-[0_12px_30px_rgba(16,185,129,.16)] transition hover:brightness-110 disabled:opacity-40"
            >
              Bahis Yap
              <span className="mt-1 block text-[10px] font-semibold normal-case tracking-normal opacity-70">
                {myBet
                  ? "Bu tur için bahis yapıldı"
                  : "Bahis yapmak için"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCashout}
              disabled={
                busy ||
                state?.phase !== "running" ||
                !hasActiveBet
              }
              className="rounded-xl border border-amber-500/30 bg-gradient-to-b from-amber-500/25 to-amber-700/20 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-amber-200 transition hover:brightness-125 disabled:opacity-40"
            >
              Cash Out
              <span className="mt-1 block text-[11px] font-black normal-case tracking-normal">
                {hasActiveBet &&
                state?.phase === "running"
                  ? `${formatCoins(
                      livePotentialPayout,
                    )} CC`
                  : hasCashedOutBet
                    ? `${formatCoins(
                        Number(
                          myBet?.payout ?? 0,
                        ),
                      )} CC alındı`
                    : myBet
                      ? "Bahis alındı"
                      : "Aktif bahis bekleniyor"}
              </span>
            </button>
          </section>

          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <ShieldCheck size={17} className="text-emerald-400" />
              Provably Fair
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                <p className="text-[9px] uppercase text-zinc-600">
                  Tur ID
                </p>
                <p className="mt-1 font-mono text-xs font-black text-zinc-300">
                  {state?.roundId ?? "—"}
                </p>
              </div>

              <div className="rounded-xl border border-white/5 bg-black/20 p-3">
                <p className="text-[9px] uppercase text-zinc-600">
                  Crash Point
                </p>
                <p className="mt-1 font-mono text-xs font-black text-emerald-300">
                  {state?.crashPoint
                    ? `${Number(
                        state.crashPoint,
                      ).toFixed(2)}x`
                    : "Gizli"}
                </p>
              </div>

              <div className="rounded-xl border border-white/5 bg-black/20 p-3 md:col-span-2">
                <p className="text-[9px] uppercase text-zinc-600">
                  HMAC Digest
                </p>
                <code className="mt-1 block truncate text-[9px] text-zinc-500">
                  {state?.digest ?? "Tur tamamlanınca açıklanır"}
                </code>
              </div>
            </div>
          </article>
        </div>

        <aside className="space-y-2.5">
          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <Users size={16} className="text-emerald-400" />
              Canlı Bahisler
              <span className="ml-auto rounded-lg bg-emerald-500/10 px-2 py-1 text-[9px] text-emerald-300">
                {(state?.bets ?? []).length}
              </span>
            </div>

            <div className="mt-3 max-h-[330px] space-y-2 overflow-y-auto">
              {(state?.bets ?? []).map((bet) => (
                <div
                  key={bet.steamId}
                  className="rounded-xl border border-white/5 bg-black/20 p-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-xs font-black text-zinc-300">
                      {bet.playerName}
                    </p>

                    <span
                      className={`text-[9px] font-black uppercase ${
                        bet.status === "cashed-out"
                          ? "text-emerald-300"
                          : bet.status === "lost"
                            ? "text-red-300"
                            : "text-amber-300"
                      }`}
                    >
                      {bet.status}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-[10px] text-zinc-600">
                    <span>{formatCoins(bet.amount)} CC</span>
                    <span>
                      {bet.cashoutMultiplier
                        ? `${Number(
                            bet.cashoutMultiplier,
                          ).toFixed(2)}x`
                        : bet.autoCashout
                          ? `Auto ${Number(
                              bet.autoCashout,
                            ).toFixed(2)}x`
                          : "Manual"}
                    </span>
                  </div>
                </div>
              ))}

              {(state?.bets ?? []).length === 0 && (
                <p className="py-8 text-center text-xs text-zinc-600">
                  Bu turda henüz bahis yok.
                </p>
              )}
            </div>
          </article>

          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <History size={16} className="text-emerald-400" />
              Son Çarpanlar
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {(state?.history ?? []).map((round) => (
                <span
                  key={round.id}
                  className={`rounded-lg border px-2.5 py-2 text-[10px] font-black ${
                    Number(round.crashPoint) >= 2
                      ? "border-emerald-500/15 bg-emerald-500/[.05] text-emerald-300"
                      : "border-red-500/15 bg-red-500/[.05] text-red-300"
                  }`}
                >
                  {Number(round.crashPoint).toFixed(2)}x
                </span>
              ))}
            </div>
          </article>

          <article className="rounded-xl border border-white/5 bg-[#0d1418] p-3">
            <div className="flex items-center gap-2 text-sm font-black text-white">
              <Trophy size={16} className="text-emerald-400" />
              Son Kazananlar
            </div>

            <div className="mt-3 space-y-2">
              {recentWinners.map((winner, index) => (
                <div
                  key={`${winner.roundId}-${winner.steamId}-${index}`}
                  className="flex items-center gap-3 rounded-xl border border-white/5 bg-black/20 p-3"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-xs font-black text-emerald-300">
                    {index + 1}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-black text-zinc-300">
                      {winner.playerName}
                    </span>
                    <span className="text-[9px] text-emerald-400">
                      {Number(
                        winner.cashoutMultiplier ?? 0,
                      ).toFixed(2)}x
                    </span>
                  </span>

                  <strong className="text-xs text-emerald-300">
                    {formatCoins(winner.payout)} CC
                  </strong>
                </div>
              ))}

              {recentWinners.length === 0 && (
                <p className="py-5 text-center text-xs text-zinc-600">
                  Henüz kazanan yok.
                </p>
              )}
            </div>
          </article>
        </aside>
      </section>
    </div>
  );
}
