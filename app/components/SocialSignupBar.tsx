"use client";

import { useEffect, useRef, useState } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import { useSubscribe } from "./NewsletterSignup";
import { isSocialArrival, shouldShowBar } from "@/lib/signup-experiment";

// Dismissible bottom bar for readers who arrived from Facebook, Instagram or
// Threads. It appears once they have read part of the story, stays away for
// readers who already subscribed, and stays closed for 14 days after a close.
// Part of the sign-up experiment in lib/signup-experiment.ts; switch it off
// with SOCIAL_BAR_ENABLED there.

type Gate = {
  social: boolean;
  subscribed: boolean;
  dismissedAt: number | null;
  now: number;
};

function readGate(): Gate {
  try {
    let social = window.sessionStorage.getItem("jw_social") === "1";
    if (
      !social &&
      isSocialArrival({
        search: window.location.search,
        referrer: document.referrer,
      })
    ) {
      window.sessionStorage.setItem("jw_social", "1");
      social = true;
    }
    const subscribed = window.localStorage.getItem("jw_subscribed") === "1";
    const raw = Number(window.localStorage.getItem("jw_bar_dismissed"));
    return {
      social,
      subscribed,
      dismissedAt: Number.isFinite(raw) && raw > 0 ? raw : null,
      now: Date.now(),
    };
  } catch {
    // Storage blocked: treat the visitor as not social so nothing shows.
    return { social: false, subscribed: false, dismissedAt: null, now: 0 };
  }
}

export default function SocialSignupBar() {
  const [gate, setGate] = useState<Gate | null>(null);
  const [fraction, setFraction] = useState(0);
  const [closed, setClosed] = useState(false);
  const [height, setHeight] = useState(0);
  const barRef = useRef<HTMLElement>(null);
  const shownSent = useRef(false);
  const { status, message, email, setEmail, onSubmit } = useSubscribe(
    "You're in. First brief lands tomorrow morning.",
    "social_bar",
  );
  const pending = status === "pending";

  // Reads the visitor's flags once, then tracks the share of the story the
  // reader has scrolled through (bottom of the screen). Runs from animation
  // frames so nothing is set synchronously during mount.
  useEffect(() => {
    let frame = 0;
    let g: Gate | null = null;
    const measure = () => {
      frame = 0;
      if (!g) {
        g = readGate();
        setGate(g);
      }
      if (!g.social) return;
      const el = document.getElementById("story");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const f = (window.innerHeight - rect.top) / rect.height;
      setFraction(Math.min(1, Math.max(0, f)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    frame = window.requestAnimationFrame(measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // After a sign-up, show the message for 4 seconds, then hide the bar.
  useEffect(() => {
    if (status !== "success") return;
    const t = window.setTimeout(() => setClosed(true), 4000);
    return () => window.clearTimeout(t);
  }, [status]);

  const show =
    !closed &&
    gate !== null &&
    shouldShowBar({ ...gate, scrolledFraction: fraction });

  // Counted once per page view, so the review can compute conversion.
  useEffect(() => {
    if (!show || shownSent.current) return;
    shownSent.current = true;
    try {
      const w = window as unknown as { dataLayer?: unknown };
      if (Array.isArray(w.dataLayer)) {
        sendGAEvent("event", "signup_bar_shown", { placement: "social_bar" });
      }
    } catch {
      // Counting is best effort.
    }
  }, [show]);

  // Keep a spacer as tall as the bar so it never covers the end of the page.
  useEffect(() => {
    const el = barRef.current;
    if (!show || !el) return;
    const update = () => setHeight(el.offsetHeight);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [show]);

  function close() {
    try {
      window.localStorage.setItem("jw_bar_dismissed", String(Date.now()));
    } catch {
      // Storage blocked; the bar still closes for this page.
    }
    setClosed(true);
  }

  if (!show) return null;

  return (
    <>
      <div aria-hidden style={{ height }} />
      <aside
        ref={barRef}
        aria-label="Newsletter sign-up"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-paper px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto max-w-3xl">
          <div data-nosnippet className="relative pr-11">
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center font-sans text-xl leading-none text-muted hover:text-ink"
            >
              <span aria-hidden>×</span>
            </button>
            <div className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
              The Morning Dispatch
            </div>
            <div className="mt-1 font-sans text-sm font-semibold leading-snug text-ink">
              Get Jackson news like this in your inbox each morning.
            </div>
            <form
              onSubmit={onSubmit}
              className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                aria-label="Email address"
                autoComplete="email"
                className="w-full min-w-0 border border-rule bg-newsprint px-3 py-2 font-sans text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none sm:max-w-xs sm:text-sm"
              />
              <button
                type="submit"
                disabled={pending}
                className="inline-block bg-ink px-5 py-2 font-sans text-sm font-bold uppercase tracking-wide text-newsprint transition-colors hover:bg-crimson disabled:opacity-60"
              >
                {pending ? "Signing you up..." : "Subscribe by email"}
              </button>
            </form>
            <div
              aria-live="polite"
              className="mt-1 font-sans text-xs text-muted"
            >
              {message}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
