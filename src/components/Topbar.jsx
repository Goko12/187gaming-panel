import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getMyWallet } from "../services/api";
import {
  Boxes,
  ChevronDown,
  CircleDollarSign,
  Coins,
  Dices,
  Gamepad2,
  Gem,
  LayoutDashboard,
  MapPinned,
  Mic,
  PackageOpen,
  Shield,
  ShoppingBag,
  Sparkles,
  Spade,
  Store,
  Trophy,
  Users,
  WalletCards,
  LogOut,
  UserRound,
  History,
  Settings,
  X,
  Zap,
} from "lucide-react";

const menus = [
  {
    id: "dashboard",
    label: "Genel Bakış",
    icon: LayoutDashboard,
    direct: true,
  },
  {
    id: "gateway",
    label: "Gateway",
    icon: MapPinned,
    items: [
      {
        id: "map",
        label: "Canlı Harita",
        description: "Oyuncuları gerçek zamanlı takip et",
        icon: MapPinned,
      },
      {
        id: "players",
        label: "Canlı Oyuncular",
        description: "Sunucudaki oyuncuları görüntüle",
        icon: Users,
      },
      {
        id: "voice",
        label: "Proximity Voice",
        description: "Yakındaki oyuncularla sesli konuş",
        icon: Mic,
      },
    ],
  },
  {
    id: "dinosaurs",
    label: "Dinozorlar",
    icon: Boxes,
    items: [
      {
        id: "inventory",
        label: "Dinozor Envanteri",
        description: "Park edilen dinozorlarını yönet",
        icon: Boxes,
      },
      {
        id: "dino-market",
        label: "Dino Market",
        description: "Dinozor paketleri ve özel teklifler",
        icon: Store,
        badge: "Yakında",
      },
      {
        id: "mutations",
        label: "Mutasyonlar",
        description: "Mutasyon bilgilerini görüntüle",
        icon: Sparkles,
        badge: "Yakında",
      },
    ],
  },
  {
    id: "games",
    label: "Oyunlar",
    icon: Gamepad2,
    items: [
      {
        id: "game-roll",
        label: "Roll",
        description: "Rulet için şansını dene",
        icon: Dices,
      },
      {
        id: "game-crash",
        label: "Crash",
        description: "Çarpan yükselmeden önce çık",
        icon: Zap,
      },
      {
        id: "game-blackjack",
        label: "Blackjack",
        description: "Krupiyeyi yen",
        icon: Spade,
      },
      {
        id: "game-crates",
        label: "Crates",
        description: "Kasaları aç, nadir ödüller kazan",
        icon: PackageOpen,
      },
    ],
  },
  {
    id: "shops",
    label: "Mağazalar",
    icon: ShoppingBag,
    items: [
      {
        id: "shop-coins",
        label: "187 Coin",
        description: "Panel bakiyeni ve işlemlerini yönet",
        icon: Coins,
      },
      {
        id: "shop-crates",
        label: "Kasa Mağazası",
        description: "Özel kasaları incele",
        icon: Gem,
      },
      {
        id: "shop-premium",
        label: "Premium",
        description: "Premium paketleri görüntüle",
        icon: Trophy,
      },
      {
        id: "shop-market",
        label: "Topluluk Pazarı",
        description: "Oyuncu ilanlarına göz at",
        icon: CircleDollarSign,
        badge: "Yakında",
      },
    ],
  },
  {
    id: "management",
    label: "Yönetim",
    icon: Shield,
    items: [
      {
        id: "economy",
        label: "Bakiye Yönetimi",
        description: "SQL cüzdanlarını ve işlemleri yönet",
        icon: WalletCards,
      },
      {
        id: "admins",
        label: "Adminler",
        description: "Yetkileri ve izinleri yönet",
        icon: Shield,
      },
      {
        id: "logs",
        label: "Loglar",
        description: "Sunucu ve işlem kayıtlarını incele",
        icon: Trophy,
      },
      {
        id: "rcon",
        label: "RCON Konsolu",
        description: "Sunucu komutlarını çalıştır",
        icon: Zap,
      },
    ],
  },
];

function MenuItem({ item, activePage, onSelect }) {
  const Icon = item.icon;
  const active = activePage === item.id;

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={`group flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
        active
          ? "border-emerald-500/30 bg-emerald-500/10"
          : "border-transparent hover:border-emerald-500/15 hover:bg-emerald-500/[.045]"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
          active
            ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
            : "border-emerald-500/15 bg-emerald-500/[.04] text-emerald-500 group-hover:text-emerald-300"
        }`}
      >
        <Icon size={17} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-black text-zinc-200 group-hover:text-white">
            {item.label}
          </span>

          {item.badge && (
            <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-[8px] font-bold uppercase text-amber-300">
              {item.badge}
            </span>
          )}
        </span>

        <span className="mt-0.5 block text-[10px] leading-4 text-zinc-600 group-hover:text-zinc-500">
          {item.description}
        </span>
      </span>
    </button>
  );
}

export default function Topbar({
  activePage,
  onPageChange,
  user,
  onLogout,
}) {
  const [openMenu, setOpenMenu] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [dropdownPosition, setDropdownPosition] =
    useState({
      left: 0,
      top: 56,
      width: 360,
    });

  const rootRef = useRef(null);
  const buttonRefs = useRef({});

  const currentMenu = menus.find(
    (menu) => menu.id === openMenu,
  );

  function updateDropdownPosition(menuId = openMenu) {
    const button = buttonRefs.current[menuId];

    if (!button) {
      return;
    }

    const rect = button.getBoundingClientRect();
    const width = Math.min(
      380,
      Math.max(330, window.innerWidth - 24),
    );

    const safeLeft = Math.max(
      12,
      Math.min(
        rect.left,
        window.innerWidth - width - 12,
      ),
    );

    setDropdownPosition({
      left: safeLeft,
      top: rect.bottom,
      width,
    });
  }

  useEffect(() => {
    function closeOutside(event) {
      const dropdown = document.getElementById(
        "187-topbar-dropdown",
      );

      const clickedInsideTopbar =
        rootRef.current?.contains(event.target);

      const clickedInsideDropdown =
        dropdown?.contains(event.target);

      if (
        !clickedInsideTopbar &&
        !clickedInsideDropdown
      ) {
        setOpenMenu("");
      }
    }

    function closeEscape(event) {
      if (event.key === "Escape") {
        setOpenMenu("");
      }
    }

    function reposition() {
      if (openMenu) {
        updateDropdownPosition(openMenu);
      }
    }

    document.addEventListener(
      "pointerdown",
      closeOutside,
    );
    document.addEventListener(
      "keydown",
      closeEscape,
    );
    window.addEventListener("resize", reposition);
    window.addEventListener(
      "scroll",
      reposition,
      true,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        closeOutside,
      );
      document.removeEventListener(
        "keydown",
        closeEscape,
      );
      window.removeEventListener(
        "resize",
        reposition,
      );
      window.removeEventListener(
        "scroll",
        reposition,
        true,
      );
    };
  }, [openMenu]);

  function toggleMenu(menuId) {
    if (openMenu === menuId) {
      setOpenMenu("");
      return;
    }

    updateDropdownPosition(menuId);
    setOpenMenu(menuId);
  }

  function selectPage(pageId) {
    onPageChange(pageId);
    setOpenMenu("");
  }


  useEffect(() => {
    let active = true;
    async function loadWallet() {
      try {
        const result = await getMyWallet();
        if (active) setWalletBalance(result.wallet?.balance ?? 0);
      } catch { /* Sayfa içi veriler ayrı hata gösterir. */ }
    }
    loadWallet();
    const id = window.setInterval(loadWallet, 3000);
    return () => { active = false; window.clearInterval(id); };
  }, []);

  return (
    <>
      <header
        ref={rootRef}
        className="sticky top-0 z-50 border-b border-emerald-500/20 bg-[#030807]/96 shadow-[0_8px_30px_rgba(0,0,0,.28)] backdrop-blur-xl"
      >
        <div className="flex h-16 items-center gap-4 px-3 md:px-5">
          <button type="button" onClick={() => selectPage("dashboard")} className="flex min-w-[205px] shrink-0 items-center gap-2 pr-4">
            <img
              src="/187-gaming-logo.png"
              alt="187 Gaming Official Community"
              className="h-11 w-11 shrink-0 rounded-full object-cover shadow-[0_0_18px_rgba(16,185,129,.18)]"
            />
            <span className="hidden text-left lg:block"><b className="block text-sm font-black">187 GAMING</b><small className="text-[8px] uppercase tracking-wider text-zinc-600">Play · Win · Dominate</small></span>
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {menus.map((menu) => {
            const Icon = menu.icon;

            const childActive = menu.items?.some(
              (item) => item.id === activePage,
            );

            const active =
              activePage === menu.id || childActive;

            const opened = openMenu === menu.id;

            if (menu.direct) {
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() =>
                    selectPage(menu.id)
                  }
                  className={`inline-flex h-14 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-black uppercase tracking-wide transition ${
                    active
                      ? "border-emerald-400 text-emerald-300"
                      : "border-transparent text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  <Icon size={16} />
                  {menu.label}
                </button>
              );
            }

            return (
              <button
                key={menu.id}
                ref={(element) => {
                  buttonRefs.current[menu.id] =
                    element;
                }}
                type="button"
                onClick={() =>
                  toggleMenu(menu.id)
                }
                className={`inline-flex h-14 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-black uppercase tracking-wide transition ${
                  active || opened
                    ? "border-emerald-400 text-emerald-300"
                    : "border-transparent text-zinc-500 hover:text-zinc-200"
                }`}
                aria-expanded={opened}
                aria-haspopup="menu"
              >
                <Icon size={16} />
                {menu.label}

                <ChevronDown
                  size={13}
                  className={`transition-transform ${
                    opened ? "rotate-180" : ""
                  }`}
                />
              </button>
            );
          })}
          </div>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <div className="hidden rounded-xl border border-emerald-500/20 bg-emerald-500/[.05] px-4 py-2 sm:block">
              <p className="text-[8px] font-black uppercase tracking-wider text-zinc-600">Bakiye</p>
              <p className="text-sm font-black text-emerald-300">{Number(walletBalance).toLocaleString("tr-TR")} CC</p>
            </div>
            <div className="relative">
              <button type="button" onClick={() => setProfileOpen(v => !v)} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.025] p-2 pr-3 hover:border-emerald-500/30">
                {user?.avatar ? <img src={user.avatar} className="h-9 w-9 rounded-lg object-cover"/> : <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-800">ST</span>}
                <span className="hidden text-left md:block"><b className="block max-w-28 truncate text-xs">{user?.displayName}</b><small className="text-[8px] uppercase text-emerald-400">{user?.role || "Admin"}</small></span>
                <ChevronDown size={13} className={profileOpen?"rotate-180":""}/>
              </button>
              {profileOpen && <div className="absolute right-0 top-[calc(100%+.6rem)] z-[100] w-72 rounded-xl border border-emerald-500/20 bg-[#07100d] p-2 shadow-2xl">
                <div className="flex items-center gap-3 border-b border-white/5 p-3"><img src={user?.avatar} className="h-12 w-12 rounded-lg object-cover"/><div><p className="font-black">{user?.displayName}</p><p className="font-mono text-[9px] text-zinc-600">{user?.steamId}</p></div></div>
                <button onClick={() => {selectPage("account");setProfileOpen(false)}} className="mt-2 flex w-full items-center gap-3 rounded-lg bg-emerald-500/10 px-3 py-2.5 text-left text-xs font-black text-emerald-300"><UserRound size={15}/>Hesap Yönetimi</button>
                <button onClick={() => {selectPage("inventory");setProfileOpen(false)}} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs text-zinc-400 hover:bg-white/5"><PackageOpen size={15}/>Envanterim</button>
                <button onClick={() => {selectPage("account");setProfileOpen(false)}} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs text-zinc-400 hover:bg-white/5"><History size={15}/>İşlem & Bahis Geçmişi</button>
                <button onClick={() => {selectPage("settings");setProfileOpen(false)}} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs text-zinc-400 hover:bg-white/5"><Settings size={15}/>Ayarlar</button>
                <button onClick={onLogout} className="mt-1 flex w-full items-center gap-3 rounded-lg border-t border-white/5 px-3 py-2.5 text-left text-xs text-red-300 hover:bg-red-500/10"><LogOut size={15}/>Çıkış Yap</button>
              </div>}
            </div>
          </div>
        </div>
      </header>

      {currentMenu &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[80] bg-black/20"
              aria-hidden="true"
              onClick={() => setOpenMenu("")}
            />

            <div
              id="187-topbar-dropdown"
              role="menu"
              className="fixed z-[90] max-h-[calc(100vh-80px)] overflow-y-auto rounded-b-2xl border border-t-0 border-emerald-500/20 bg-[#08130f]/[.99] shadow-[0_24px_70px_rgba(0,0,0,.75)] backdrop-blur-xl"
              style={{
                left: dropdownPosition.left,
                top: dropdownPosition.top,
                width: dropdownPosition.width,
              }}
            >
              <div className="flex items-center justify-between border-b border-emerald-500/10 px-4 py-3">
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-emerald-400">
                  <currentMenu.icon size={14} />
                  {currentMenu.label}
                </div>

                <button
                  type="button"
                  onClick={() => setOpenMenu("")}
                  className="rounded-lg p-1.5 text-zinc-600 transition hover:bg-white/5 hover:text-zinc-300"
                  aria-label="Menüyü kapat"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="grid gap-1 p-2">
                {currentMenu.items.map((item) => (
                  <MenuItem
                    key={item.id}
                    item={item}
                    activePage={activePage}
                    onSelect={selectPage}
                  />
                ))}
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
