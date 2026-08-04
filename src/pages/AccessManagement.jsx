import {
  Check,
  RefreshCw,
  Save,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getAccessRoles,
  getAccessUsers,
  saveAccessUser,
} from "../services/api";

const EMPTY_FORM = {
  steamId: "",
  displayName: "",
  role: "member",
  status: "active",
  permissions: [],
  note: "",
};

function fmt(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("tr-TR");
}

export default function AccessManagement({
  currentUser,
}) {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState({});
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const permissions = useMemo(
    () =>
      Array.from(
        new Set(
          Object.values(roles).flat(),
        ),
      )
        .filter((item) => item !== "*")
        .sort(),
    [roles],
  );

  async function load() {
    setLoading(true);
    setError("");

    try {
      const [userData, roleData] =
        await Promise.all([
          getAccessUsers(),
          getAccessRoles(),
        ]);

      setUsers(userData.users ?? []);
      setRoles(roleData.roles ?? {});
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function selectUser(user) {
    setForm({
      steamId: user.steamId,
      displayName: user.displayName ?? "",
      role: user.role ?? "member",
      status: user.status ?? "active",
      permissions: user.permissions ?? [],
      note: user.note ?? "",
    });
    setMessage("");
    setError("");
  }

  function togglePermission(permission) {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }));
  }

  async function save() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const result = await saveAccessUser(form);
      setMessage(
        `${result.user.displayName || result.user.steamId} kaydedildi.`,
      );
      await load();
      selectUser(result.user);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[.24em] text-emerald-400">
            V5.5 · Güvenlik
          </p>
          <h1 className="mt-1 text-2xl font-black">
            Kullanıcı ve Yetki Yönetimi
          </h1>
          <p className="mt-1 text-xs text-zinc-600">
            Steam giriş izni, site rolü ve özel izinleri SQL üzerinden yönet.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[.03] px-4 py-2 text-xs font-black text-zinc-300"
        >
          <RefreshCw size={15} />
          Yenile
        </button>
      </header>

      {(error || message) && (
        <div className={`rounded-xl border px-4 py-3 text-xs ${
          error
            ? "border-red-500/20 bg-red-500/[.06] text-red-300"
            : "border-emerald-500/20 bg-emerald-500/[.06] text-emerald-300"
        }`}>
          {error || message}
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(380px,.9fr)]">
        <article className="overflow-hidden rounded-2xl border border-white/5 bg-[#101114]">
          <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
            <div className="flex items-center gap-2">
              <ShieldCheck size={17} className="text-emerald-400" />
              <h2 className="text-sm font-black">Panel Kullanıcıları</h2>
            </div>
            <span className="text-xs text-zinc-600">{users.length} hesap</span>
          </div>

          <div className="divide-y divide-white/5">
            {loading && (
              <p className="p-5 text-xs text-zinc-600">Yükleniyor...</p>
            )}

            {!loading && users.map((user) => (
              <button
                key={user.steamId}
                type="button"
                onClick={() => selectUser(user)}
                className={`flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[.025] ${
                  form.steamId === user.steamId
                    ? "bg-emerald-500/[.06]"
                    : ""
                }`}
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-900 text-xs font-black text-zinc-600">
                    {(user.displayName || "ST").slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-black text-zinc-200">
                      {user.displayName || user.steamId}
                    </p>
                    <span className="rounded-full border border-emerald-500/15 bg-emerald-500/10 px-2 py-0.5 text-[8px] font-black uppercase text-emerald-300">
                      {user.role}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[8px] font-black uppercase ${
                      user.status === "active"
                        ? "bg-emerald-500/10 text-emerald-300"
                        : "bg-red-500/10 text-red-300"
                    }`}>
                      {user.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[9px] text-zinc-700">
                    {user.steamId}
                  </p>
                  <p className="mt-1 text-[9px] text-zinc-700">
                    Son giriş: {fmt(user.lastLoginAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </article>

        <article className="rounded-2xl border border-white/5 bg-[#101114] p-5">
          <div className="mb-4 flex items-center gap-2">
            <UserPlus size={17} className="text-emerald-400" />
            <h2 className="text-sm font-black">Hesap Düzenle / Ekle</h2>
          </div>

          <div className="grid gap-3">
            <label className="text-[10px] font-black uppercase tracking-wider text-zinc-600">
              Steam64 ID
              <input
                value={form.steamId}
                onChange={(e) => setForm({...form, steamId: e.target.value})}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 font-mono text-xs text-zinc-200 outline-none focus:border-emerald-500/30"
              />
            </label>

            <label className="text-[10px] font-black uppercase tracking-wider text-zinc-600">
              Görünen Ad
              <input
                value={form.displayName}
                onChange={(e) => setForm({...form, displayName: e.target.value})}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-zinc-200 outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-600">
                Site Rolü
                <select
                  value={form.role}
                  onChange={(e) => setForm({...form, role: e.target.value})}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b0c0f] px-3 py-2.5 text-xs text-zinc-200"
                >
                  {Object.keys(roles).map((role) => (
                    <option key={role} value={role}>{role.toUpperCase()}</option>
                  ))}
                </select>
              </label>

              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-600">
                Durum
                <select
                  value={form.status}
                  onChange={(e) => setForm({...form, status: e.target.value})}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b0c0f] px-3 py-2.5 text-xs text-zinc-200"
                >
                  <option value="active">ACTIVE</option>
                  <option value="disabled">DISABLED</option>
                  <option value="banned">BANNED</option>
                </select>
              </label>
            </div>

            <label className="text-[10px] font-black uppercase tracking-wider text-zinc-600">
              Not
              <textarea
                value={form.note}
                onChange={(e) => setForm({...form, note: e.target.value})}
                rows={2}
                className="mt-1.5 w-full resize-none rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs text-zinc-200"
              />
            </label>

            <div>
              <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-zinc-600">
                Ek Özel İzinler
              </p>
              <div className="grid max-h-56 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-white/5 bg-black/20 p-2 sm:grid-cols-2">
                {permissions.map((permission) => {
                  const selected = form.permissions.includes(permission);
                  return (
                    <button
                      key={permission}
                      type="button"
                      onClick={() => togglePermission(permission)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left font-mono text-[9px] transition ${
                        selected
                          ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
                          : "border-transparent text-zinc-600 hover:bg-white/[.03]"
                      }`}
                    >
                      <span className={`flex h-4 w-4 items-center justify-center rounded border ${
                        selected ? "border-emerald-400 bg-emerald-500 text-zinc-950" : "border-zinc-700"
                      }`}>
                        {selected && <Check size={11} />}
                      </span>
                      {permission}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-xs font-black text-zinc-400"
              >
                Yeni Hesap
              </button>
              <button
                type="button"
                onClick={save}
                disabled={saving || !form.steamId}
                className="ml-auto inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-black text-zinc-950 disabled:opacity-40"
              >
                <Save size={15} />
                {saving ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </div>
          </div>
        </article>
      </div>

      <p className="text-[10px] text-zinc-700">
        Mevcut kullanıcı: {currentUser?.displayName} · {currentUser?.role}
      </p>
    </section>
  );
}
