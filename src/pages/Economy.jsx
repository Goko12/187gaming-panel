import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CircleDollarSign,
  Database,
  History,
  RefreshCw,
  Search,
  Settings2,
  UserRound,
  WalletCards,
} from "lucide-react";
import {
  adjustWallet,
  getEconomyTransactions,
  getEconomyWallets,
  setWalletBalance,
} from "../services/api";

function formatCoins(value) {
  return Number(value ?? 0).toLocaleString("tr-TR");
}

function formatDate(value) {
  return new Date(value).toLocaleString("tr-TR");
}

export default function Economy() {
  const [wallets, setWallets] = useState([]);
  const [transactions, setTransactions] =
    useState([]);
  const [query, setQuery] = useState("");
  const [selectedSteamId, setSelectedSteamId] =
    useState("");
  const [amount, setAmount] = useState(10000);
  const [reason, setReason] = useState(
    "Admin bakiye düzenlemesi",
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] =
    useState("");

  const selectedWallet = useMemo(
    () =>
      wallets.find(
        (wallet) =>
          wallet.steamId === selectedSteamId,
      ) ??
      wallets[0] ??
      null,
    [wallets, selectedSteamId],
  );

  async function loadData() {
    try {
      const [walletData, transactionData] =
        await Promise.all([
          getEconomyWallets(query),
          getEconomyTransactions(),
        ]);

      setWallets(walletData.wallets ?? []);
      setTransactions(
        transactionData.transactions ?? [],
      );

      setSelectedSteamId((currentSteamId) => {
        if (!walletData.wallets?.length) {
          return "";
        }

        const selectionStillExists =
          walletData.wallets.some(
            (wallet) =>
              wallet.steamId ===
              currentSteamId,
          );

        return selectionStillExists
          ? currentSteamId
          : walletData.wallets[0].steamId;
      });

      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(
      loadData,
      250,
    );

    const intervalId = window.setInterval(
      loadData,
      3000,
    );

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [query]);

  async function changeBalance(delta) {
    if (!selectedWallet) {
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setErrorMessage("");

      const result = await adjustWallet({
        steamId:
          selectedWallet.steamId,
        displayName:
          selectedWallet.displayName,
        amount: delta,
        reason,
      });

      setMessage(
        `Yeni bakiye: ${formatCoins(
          result.wallet.balance,
        )} CC`,
      );

      await loadData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function applyExactBalance() {
    if (!selectedWallet) {
      return;
    }

    try {
      setBusy(true);
      setMessage("");
      setErrorMessage("");

      const result =
        await setWalletBalance({
          steamId:
            selectedWallet.steamId,
          displayName:
            selectedWallet.displayName,
          balance: Number(amount),
          reason,
        });

      setMessage(
        `Bakiye ${formatCoins(
          result.wallet.balance,
        )} CC olarak ayarlandı.`,
      );

      await loadData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <header className="mb-3 flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
            <Database size={15} />
            SQL Ekonomi
          </div>

          <h1 className="mt-1 text-2xl font-black text-white md:text-3xl">
            Bakiye Yönetimi
          </h1>

          <p className="mt-1 max-w-2xl text-xs text-zinc-500">
            Tüm oyunların kullandığı ortak 187 Coin
            cüzdanlarını ve SQL işlem geçmişini yönet.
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

      <section className="grid gap-3 xl:grid-cols-[310px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-white/5 bg-[#111116] p-3.5">
          <div className="flex items-center gap-2">
            <WalletCards
              size={17}
              className="text-emerald-400"
            />

            <h2 className="font-black text-white">
              SQL Cüzdanları
            </h2>

            <span className="ml-auto rounded-full border border-white/5 bg-white/[.03] px-2 py-1 text-[9px] font-bold text-zinc-600">
              {wallets.length}
            </span>
          </div>

          <div className="relative mt-4">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600"
            />

            <input
              value={query}
              onChange={(event) =>
                setQuery(event.target.value)
              }
              placeholder="Steam adı veya Steam64 ID"
              className="w-full rounded-xl border border-white/10 bg-black/20 py-2.5 pl-9 pr-3 text-xs text-zinc-300 outline-none focus:border-emerald-500/40"
            />
          </div>

          <div className="mt-2.5 max-h-[520px] space-y-1.5 overflow-y-auto pr-1">
            {wallets.map((wallet) => (
              <button
                key={wallet.steamId}
                type="button"
                onClick={() =>
                  setSelectedSteamId(
                    wallet.steamId,
                  )
                }
                className={`w-full rounded-lg border p-2.5 text-left transition ${
                  selectedWallet?.steamId ===
                  wallet.steamId
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : "border-white/5 bg-black/20 hover:border-white/10"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/5 bg-white/[.03] text-zinc-500">
                    <UserRound size={16} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-black text-zinc-200">
                      {wallet.displayName ||
                        "Steam Oyuncusu"}
                    </span>

                    <span className="mt-0.5 block truncate font-mono text-[9px] text-zinc-600">
                      {wallet.steamId}
                    </span>
                  </span>

                  <span className="shrink-0 text-xs font-black text-emerald-300">
                    {formatCoins(
                      wallet.balance,
                    )}
                  </span>
                </div>
              </button>
            ))}

            {wallets.length === 0 && (
              <p className="py-8 text-center text-xs text-zinc-600">
                Henüz SQL cüzdanı bulunamadı.
              </p>
            )}
          </div>
        </aside>

        <div className="space-y-3">
          <article className="rounded-xl border border-white/5 bg-[#111116] p-4">
            <div className="flex items-center gap-2">
              <CircleDollarSign
                size={18}
                className="text-emerald-400"
              />

              <h2 className="font-black text-white">
                Seçili Cüzdan
              </h2>
            </div>

            {selectedWallet ? (
              <>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-white/5 bg-black/20 p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                      Oyuncu
                    </p>

                    <p className="mt-1 text-xl font-black text-white">
                      {selectedWallet.displayName ||
                        "Steam Oyuncusu"}
                    </p>

                    <p className="mt-1 font-mono text-[10px] text-zinc-600">
                      {selectedWallet.steamId}
                    </p>
                  </div>

                  <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/[.045] p-3">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                      Mevcut Bakiye
                    </p>

                    <p className="mt-1 text-xl font-black text-emerald-300">
                      {formatCoins(
                        selectedWallet.balance,
                      )}{" "}
                      CC
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  <label>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                      Miktar
                    </span>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={amount}
                      onChange={(event) =>
                        setAmount(
                          event.target.value,
                        )
                      }
                      className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-lg font-black text-zinc-200 outline-none focus:border-emerald-500/40"
                    />
                  </label>

                  <label>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-600">
                      İşlem Açıklaması
                    </span>

                    <input
                      value={reason}
                      onChange={(event) =>
                        setReason(
                          event.target.value,
                        )
                      }
                      maxLength={160}
                      className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-xs text-zinc-300 outline-none focus:border-emerald-500/40"
                    />
                  </label>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      changeBalance(
                        Math.abs(
                          Number(amount),
                        ),
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-black text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
                  >
                    <ArrowUpCircle size={16} />
                    Coin Ekle
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      changeBalance(
                        -Math.abs(
                          Number(amount),
                        ),
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs font-black text-red-300 transition hover:border-red-500/40 disabled:opacity-40"
                  >
                    <ArrowDownCircle size={16} />
                    Coin Sil
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={applyExactBalance}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs font-black text-amber-300 transition hover:border-amber-500/40 disabled:opacity-40"
                  >
                    <Settings2 size={16} />
                    Bakiyeyi Ayarla
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-5 text-sm text-zinc-600">
                Düzenlemek için bir cüzdan seç.
              </p>
            )}
          </article>

          <article className="rounded-xl border border-white/5 bg-[#111116] p-3.5">
            <div className="flex items-center gap-2">
              <History
                size={17}
                className="text-emerald-400"
              />

              <h2 className="font-black text-white">
                SQL İşlem Geçmişi
              </h2>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[9px] uppercase tracking-wider text-zinc-600">
                    <th className="px-3 py-2">
                      Steam64 ID
                    </th>
                    <th className="px-3 py-2">
                      İşlem
                    </th>
                    <th className="px-3 py-2">
                      Miktar
                    </th>
                    <th className="px-3 py-2">
                      Önce
                    </th>
                    <th className="px-3 py-2">
                      Sonra
                    </th>
                    <th className="px-3 py-2">
                      Açıklama
                    </th>
                    <th className="px-3 py-2">
                      Tarih
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {transactions.map(
                    (transaction) => (
                      <tr
                        key={transaction.id}
                        className="border-b border-white/[.035] text-xs text-zinc-400"
                      >
                        <td className="px-3 py-3 font-mono text-[10px]">
                          {transaction.steamId}
                        </td>

                        <td className="px-3 py-3 font-mono text-[10px]">
                          {transaction.type}
                        </td>

                        <td
                          className={`px-3 py-3 font-black ${
                            transaction.amount >
                            0
                              ? "text-emerald-300"
                              : "text-red-300"
                          }`}
                        >
                          {transaction.amount >
                          0
                            ? "+"
                            : ""}
                          {formatCoins(
                            transaction.amount,
                          )}{" "}
                          CC
                        </td>

                        <td className="px-3 py-3">
                          {formatCoins(
                            transaction.balanceBefore,
                          )}
                        </td>

                        <td className="px-3 py-3 font-black text-zinc-300">
                          {formatCoins(
                            transaction.balanceAfter,
                          )}
                        </td>

                        <td className="max-w-[220px] truncate px-3 py-3">
                          {transaction.reason}
                        </td>

                        <td className="px-3 py-3 text-[10px] text-zinc-600">
                          {formatDate(
                            transaction.createdAt,
                          )}
                        </td>
                      </tr>
                    ),
                  )}

                  {transactions.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-3 py-8 text-center text-xs text-zinc-600"
                      >
                        Henüz işlem kaydı yok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
