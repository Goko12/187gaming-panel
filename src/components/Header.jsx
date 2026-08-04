export default function Header() {
  return (
    <header className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-emerald-400">
          Kontrol Merkezi
        </p>

        <h1 className="mt-1 text-2xl font-black md:text-3xl">
          The Isle Evrima
        </h1>

        <p className="mt-1 text-xs text-zinc-600">
          187gaming.com.tr sunucu yönetim paneli
        </p>
      </div>
    </header>
  );
}
