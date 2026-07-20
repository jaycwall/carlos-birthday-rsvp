import type { ReactNode } from "react";

export function Banner({
  tone = "warning",
  title,
  children,
}: {
  tone?: "warning" | "danger";
  title: string;
  children?: ReactNode;
}) {
  const toneClasses =
    tone === "danger"
      ? "border-rose-300 bg-rose-50 text-rose-900"
      : "border-amber-300 bg-amber-50 text-amber-900";
  return (
    <div className={`rounded-xl border px-4 py-3 ${toneClasses}`}>
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-sm opacity-90">{children}</div>}
    </div>
  );
}
