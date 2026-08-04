export default function Placeholder({ title, eyebrow = "Yönetim" }) {
  return <div><p className="text-[10px] font-black uppercase tracking-[.28em] text-emerald-400">{eyebrow}</p><h1 className="mt-1 text-3xl font-black">{title}</h1><div className="mt-5 rounded-xl border border-dashed border-white/10 bg-[#111116] p-10 text-center text-sm text-zinc-600">Bu V2 modülü bir sonraki aşamada bağlanacak.</div></div>;
}
