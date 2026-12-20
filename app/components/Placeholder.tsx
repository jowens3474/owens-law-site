import { site } from "@/lib/site";

// Decorative stand-in for article art. No external images, so each story gets a
// deterministic tinted "plate" with the publication monogram, like a newspaper
// placeholder cut. The tints are --jw-tint-* variables (app/globals.css), so
// they darken with the page.
const TINTS: [string, string][] = [0, 1, 2, 3, 4, 5].map((i) => [
  `var(--jw-tint-${i}-a)`,
  `var(--jw-tint-${i}-b)`,
]);

function hash(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export default function Placeholder({
  seed,
  label,
  className = "",
  monogram = true,
}: {
  seed: string;
  label?: string;
  className?: string;
  monogram?: boolean;
}) {
  const [from, to] = TINTS[hash(seed) % TINTS.length];
  return (
    <div
      aria-hidden
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
    >
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, var(--color-newsprint) 0 1px, transparent 1px 9px)",
        }}
      />
      {monogram && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className="font-serif font-black text-ink/60 select-none"
            style={{ fontSize: "clamp(2rem, 8vw, 4.5rem)" }}
          >
            {site.shortName
              .split(" ")
              .map((w) => w[0])
              .join("")}
          </span>
        </div>
      )}
      {label && (
        <span className="absolute bottom-2 left-2 bg-ink px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-widest text-newsprint">
          {label}
        </span>
      )}
    </div>
  );
}
