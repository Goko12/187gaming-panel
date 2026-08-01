import SidebarItem from "./SidebarItem";

const menuItems = [
  {
    id: "dashboard",
    label: "Dashboard",
  },
  {
    id: "players",
    label: "Oyuncular",
  },
];

export default function Sidebar({
  activePage,
  onPageChange,
}) {
  return (
    <aside className="border-r border-zinc-800 bg-zinc-900/70 p-5">
      <div className="mb-10 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 font-black text-zinc-950">
          187
        </div>

        <div>
          <p className="font-black tracking-wide">
            187 Gaming
          </p>

          <p className="text-xs text-zinc-500">
            Control Panel
          </p>
        </div>
      </div>

      <nav className="space-y-2">
        {menuItems.map((item) => (
          <SidebarItem
            key={item.id}
            label={item.label}
            active={activePage === item.id}
            onClick={() => onPageChange(item.id)}
          />
        ))}
      </nav>

      <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Sunucu
        </p>

        <div className="mt-3 flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="font-semibold">
            Online
          </span>
        </div>

        <p className="mt-2 text-xs text-zinc-500">
          Gateway · 188.132.197.179
        </p>
      </div>
    </aside>
  );
}