type Props = {
  label: string;           // usually an email or fallback like "Anon"
  size?: number;           // px (optional)
  className?: string;      // extra tailwind classes
  colorIndex?: number;     // 0..N forces a color (optional)
};

const COLORS = [
  "bg-pink-600",
  "bg-indigo-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-fuchsia-600",
  "bg-cyan-600",
  "bg-teal-600",
  "bg-rose-600",
];

function pickColor(label: string, forced?: number) {
  if (typeof forced === "number") return COLORS[Math.abs(forced) % COLORS.length];
  let sum = 0;
  for (let i = 0; i < label.length; i++) sum += label.charCodeAt(i);
  return COLORS[sum % COLORS.length];
}

export default function Avatar({ label, size = 32, className = "", colorIndex }: Props) {
  const initial = (label?.trim()?.[0] || "?").toUpperCase();
  const color = pickColor(label || "?", colorIndex);
  const style = { width: size, height: size, minWidth: size, minHeight: size };

  return (
    <div
      className={`rounded-full flex items-center justify-center text-white font-bold text-xs ${color} ${className}`}
      style={style}
      title={label}
    >
      {initial}
    </div>
  );
}
