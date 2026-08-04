import { Gamepad2, LockKeyhole, ShieldCheck } from "lucide-react";

function SteamIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        fill="currentColor"
        d="M12 2a10 10 0 0 0-9.8 8.1l5.3 2.2a3.2 3.2 0 0 1 1.8-1l2.4-3.5a4.2 4.2 0 1 1 4 5.4l-3.4 2.4a3.2 3.2 0 0 1-6.2.6l-3.5-1.5A10 10 0 1 0 12 2Zm-2.7 14.9a1.9 1.9 0 1 0-1.7-2.8l1.1.5a1.4 1.4 0 1 1-1.1 2.5l-1-.4a1.9 1.9 0 0 0 2.7.2Zm6.6-5.1a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Zm0-.7a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z"
      />
    </svg>
  );
}

export default function Login({ reason = "" }) {
  const errorText =
    reason === "denied"
      ? "Bu Steam hesabı devre dışı bırakılmış veya yasaklanmış."
      : reason === "failed"
        ? "Steam ile giriş tamamlanamadı. Tekrar deneyebilirsin."
        : "";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#030605]/45 px-5 py-10 text-white backdrop-blur-[1px]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(16,185,129,.16),transparent_42%)]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-emerald-500/5" />

      <section className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#101319]/95 p-7 shadow-2xl shadow-black/40 backdrop-blur md:p-9">
        <div className="flex items-center gap-3">
          <img
            src="/187-gaming-logo.png"
            alt="187 Gaming Official Community"
            className="h-14 w-14 shrink-0 rounded-full object-cover shadow-lg shadow-emerald-500/15"
          />
          <div>
            <p className="font-black tracking-wide">187 Gaming</p>
            <p className="text-xs text-zinc-500">The Isle Admin Panel V3</p>
          </div>
        </div>

        <div className="mt-9">
          <p className="text-xs font-bold uppercase tracking-[0.28em] text-emerald-400">
            Güvenli yönetim
          </p>
          <h1 className="mt-2 text-3xl font-black">Steam ile giriş yap</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Herkes Steam hesabıyla katılabilir. İlk girişte hesabın otomatik olarak Member rolüyle oluşturulur; Steam şifren panelle paylaşılmaz.
          </p>
        </div>

        {errorText && (
          <div className="mt-5 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {errorText}
          </div>
        )}

        <a
          href="/api/auth/steam"
          className="mt-7 flex w-full items-center justify-center gap-3 rounded-2xl bg-[#1b6aa5] px-5 py-3.5 text-sm font-black text-white transition hover:bg-[#217ab9] focus:outline-none focus:ring-2 focus:ring-sky-400/70"
        >
          <SteamIcon />
          Steam ile giriş yap
        </a>

        <div className="mt-7 grid grid-cols-3 gap-2">
          {[
            [ShieldCheck, "Otomatik Member"],
            [LockKeyhole, "Güvenli oturum"],
            [Gamepad2, "Steam kimliği"],
          ].map(([Icon, label]) => (
            <div
              key={label}
              className="rounded-2xl border border-white/5 bg-black/20 px-2 py-3 text-center"
            >
              <Icon size={16} className="mx-auto text-emerald-400" />
              <p className="mt-2 text-[10px] font-semibold text-zinc-500">{label}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
