"use client";

import { sendGAEvent } from "@next/third-parties/google";
import { useReportWebVitals } from "next/web-vitals";

// Field Core Web Vitals, sent as GA4 events named after the metric.
// Mounted only where GoogleAnalytics is, so it is inert without analytics.
const REPORTED = new Set(["LCP", "CLS", "INP"]);

function report(metric: {
  name: string;
  value: number;
  id: string;
  rating?: string;
}) {
  if (!REPORTED.has(metric.name)) return;
  sendGAEvent("event", metric.name, {
    value: Math.round(metric.name === "CLS" ? metric.value * 1000 : metric.value),
    metric_id: metric.id,
    metric_rating: metric.rating,
    non_interaction: true,
  });
}

export default function WebVitals() {
  useReportWebVitals(report);
  return null;
}
