import {
  FileText,
  Home,
  Map,
  Mic,
  Settings,
  Shield,
  Terminal,
  Users,
  Wrench,
} from "lucide-react";

const groups = [
  {
    title: "Genel",
    items: [
      {
        id: "dashboard",
        label: "Dashboard",
        icon: Home,
      },
      {
        id: "players",
        label: "Oyuncular",
        icon: Users,
      },
      {
        id: "map",
        label: "Harita",
        icon: Map,
      },
      {
        id: "voice",
        label: "Proximity Voice",
        icon: Mic,
      },
    ],
  },
  {
    title: "Yönetim",
    items: [
      {
        id: "admins",
        label: "Adminler",
        icon: Shield,
      },
      {
        id: "server",
        label: "Sunucu Yönetimi",
        icon: Wrench,
      },
      {
        id: "logs",
        label: "Loglar",
        icon: FileText,
      },
      {
        id: "rcon",
        label: "RCON Konsolu",
        icon: Terminal,
      },
    ],
  },
  {
    title: "Sistem",
    items: [
      {
        id: "settings",
        label: "Ayarlar",
        icon: Settings,
      },
    ],
  },
];

import {
  useRef,
  useState,
} from "react";

export default function Sidebar({
  activePage,
  onPageChange,
}) {
  const [open, setOpen] =
    useState(false);
  const closeTimer =
    useRef(null);

  function openSidebar() {
    window.clearTimeout(
      closeTimer.current,
    );
    setOpen(true);
  }

  function scheduleClose() {
    window.clearTimeout(
      closeTimer.current,
    );
    closeTimer.current =
      window.setTimeout(
        () => setOpen(false),
        250,
      );
  }

  return (
    <>
      <aside
        aria-label="Dar menü göstergesi"
        onMouseEnter={openSidebar}
        className={`fixed bottom-0 left-0 top-16 z-[90] w-14 border-r border-emerald-500/20 bg-[#0c0d11] shadow-[8px_0_24px_rgba(0,0,0,.32)] transition-opacity duration-200 ${
          open ? "opacity-0" : "opacity-100"
        }`}
      >
        <nav className="h-full overflow-hidden px-2 py-4">
          {groups.map((group) => (
            <section key={group.title} className="mb-5">
              <div className="h-[18px]" aria-hidden="true" />

              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;

                  return (
                    <div
                      key={item.id}
                      title={item.label}
                      className={`flex h-11 w-10 items-center justify-center rounded-xl border transition ${
                        active
                          ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-300 shadow-[0_0_18px_rgba(16,185,129,.12)]"
                          : "border-transparent text-zinc-300"
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>
      </aside>

      <div
        className="fixed bottom-0 left-0 top-16 z-[100] w-2"
        onMouseEnter={openSidebar}
        aria-hidden="true"
      />

      <aside
        onMouseEnter={openSidebar}
        onMouseLeave={scheduleClose}
        className={`fixed bottom-0 left-0 top-16 z-[110] w-[232px] border-r border-emerald-500/20 bg-[#0c0d11]/98 shadow-2xl backdrop-blur-xl transition-transform duration-300 ease-out ${
          open
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        <nav className="h-full overflow-y-auto px-3 py-4">
          {groups.map((group) => (
            <section key={group.title} className="mb-5">
              <p className="mb-2 px-3 text-[8px] font-black uppercase tracking-[.28em] text-zinc-700">
                {group.title}
              </p>

              <div className="space-y-1.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onPageChange(item.id);
                        setOpen(false);
                      }}
                      className={`flex h-11 w-full items-center gap-3 rounded-xl border px-3 text-left text-xs font-bold transition ${
                        active
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                          : "border-transparent text-zinc-500 hover:border-white/5 hover:bg-white/[.035] hover:text-zinc-200"
                      }`}
                    >
                      <Icon size={17} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>
      </aside>
    </>
  );
}
