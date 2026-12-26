"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { sendGAEvent } from "@next/third-parties/google";

// A Link that reports a click on a recommendation to Analytics as
// read_next_click, with the placement it was clicked in and the story it points
// to. Does nothing when Analytics is not loaded, and never throws: counting must
// not get in the way of navigation.
function reportClick(placement: string, slug: string) {
  try {
    const w = window as unknown as { dataLayer?: unknown };
    if (!Array.isArray(w.dataLayer)) return;
    sendGAEvent("event", "read_next_click", { placement, slug });
  } catch {
    // Counting is best effort.
  }
}

export default function TrackedLink({
  placement,
  slug,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { placement: string; slug: string }) {
  return (
    <Link
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        reportClick(placement, slug);
      }}
    />
  );
}
