export function Bar({ value, max, warn }: { value: number; max: number; warn?: boolean }) {
  return (
    <div className="h-1.5 w-full rounded-full bg-rule/60">
      <div className={`h-full rounded-full ${warn ? "bg-warn" : "bg-ink/70"}`} style={{ width: `${max ? Math.max(2, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-rule bg-card p-4 sm:p-5">
      <h2 className="mb-3 font-display text-lg font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export const Empty = () => <p className="text-sm text-muted">Chưa có dữ liệu.</p>;
