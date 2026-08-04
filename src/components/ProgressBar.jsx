export default function ProgressBar({ label, value, description, barClassName }) {
  const safeValue = Math.max(0, Math.min(Number(value) || 0, 100));
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs">
        <span className="font-semibold text-zinc-300">{label}</span>
        <span className="text-zinc-600">{description}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
        <div className={`h-full rounded-full transition-all duration-500 ${barClassName}`} style={{ width: `${safeValue}%` }} />
      </div>
    </div>
  );
}
