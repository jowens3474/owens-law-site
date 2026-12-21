import type { Summary } from "@/lib/summaries";

export default function SummaryBox({
  summary,
  checkedLabel,
}: {
  summary: Summary;
  checkedLabel: string;
}) {
  return (
    <aside aria-label="The short version" className="mt-6 border border-rule bg-paper p-5">
      <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
        The short version
      </h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 font-sans text-base text-ink">
        {summary.points.map((p, i) => (
          <li key={`${i}-${p}`}>{p}</li>
        ))}
      </ul>
      <p className="mt-3 font-sans text-xs text-muted">
        Checked by {summary.editor} · {checkedLabel}
      </p>
    </aside>
  );
}
