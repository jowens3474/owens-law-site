"use client";

import { useState, type ReactNode } from "react";

// Chip styling follows app/components/SportsTabs.tsx; these are buttons, so
// they are also at least 44px tall.
const chip =
  "inline-flex min-h-11 items-center border px-3 font-sans text-xs font-bold uppercase tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson";
const chipOff = `${chip} border-rule text-ink hover:border-ink hover:text-crimson`;
const chipOn = `${chip} border-ink bg-ink text-newsprint`;

export interface AreaFilterItem {
  id: string;
  area: string;
  // The entry, already rendered on the server.
  node: ReactNode;
}

// The neighborhood chips over a list, and the list itself. Picking an area
// hides the other entries; it never removes them from the page, so the full
// list is in the HTML for readers without JavaScript and for search engines.
// The choice is browser state only: a query string would make the page render
// on demand.
export default function AreaFilter({
  areas,
  items,
}: {
  areas: string[];
  items: AreaFilterItem[];
}) {
  const [area, setArea] = useState<string | null>(null);
  const shown = area === null ? items.length : items.filter((i) => i.area === area).length;

  return (
    <div>
      <div
        role="group"
        aria-label="Filter by neighborhood"
        className="flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={area === null}
          onClick={() => setArea(null)}
          className={area === null ? chipOn : chipOff}
        >
          All
        </button>
        {areas.map((a) => (
          <button
            key={a}
            type="button"
            aria-pressed={area === a}
            onClick={() => setArea(a)}
            className={area === a ? chipOn : chipOff}
          >
            {a}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {area === null
          ? `Showing all ${items.length} spots`
          : `Showing ${shown} of ${items.length} spots, in ${area}`}
      </p>
      <ol className="mt-4">
        {items.map((item) => (
          <li
            key={item.id}
            hidden={area !== null && item.area !== area}
            className="border-b border-rule py-5"
          >
            {item.node}
          </li>
        ))}
      </ol>
    </div>
  );
}
