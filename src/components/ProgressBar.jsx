export default function ProgressBar({
  label,
  value,
  description,
  barClassName,
}) {
  const safeValue = Math.max(0, Math.min(Number(value) || 0, 100));

  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-zinc-400">{description}</span>
      </div>

      <div className="h-3 overflow-hidden rounded-full bg-zinc-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barClassName}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}
