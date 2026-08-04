export default function SidebarItem({ label, icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition ${
        active
          ? "bg-emerald-500 text-zinc-950 shadow-[0_10px_24px_rgba(16,185,129,.14)]"
          : "text-zinc-500 hover:bg-white/5 hover:text-zinc-100"
      }`}
    >
      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-black ${active ? "bg-black/10" : "bg-white/5 group-hover:bg-white/10"}`}>
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </button>
  );
}
