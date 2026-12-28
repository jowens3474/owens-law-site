"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { categories, site } from "@/lib/site";
import SearchForm from "./SearchForm";
import Wordmark from "./Wordmark";

// Once the page has scrolled past roughly the masthead, the bar shows a small
// wordmark so readers always know where they are and have a way home.
const SCROLLED_AT = 160;

function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
const isScrolled = () => window.scrollY > SCROLLED_AT;
const notScrolled = () => false;

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.6-3.6" />
    </svg>
  );
}

export default function NavBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Any navigation (a tapped link, a submitted search, the back button)
  // closes the menu: when the path changes, the open flag is reset during
  // render, which is React's pattern for state derived from a prop.
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    setOpen(false);
  }
  const toggleRef = useRef<HTMLButtonElement>(null);
  const scrolled = useSyncExternalStore(subscribeScroll, isScrolled, notScrolled);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const front = [
    { name: "Home", href: "/" },
    ...categories.map((c) => ({ name: c.name, href: `/category/${c.slug}` })),
    { name: "Sports", href: "/sports" },
  ];
  const GUIDES_LINK = { name: "Guides", href: "/guides" };
  const PIPELINE = { name: "Pipeline", href: "/pipeline" };
  const LAWS = { name: "Laws", href: "/laws" };
  const PRO = { name: "Pro", href: "/pro" };
  const FOOD = { name: "Food", href: "/food" };
  // Laptop row: Guides takes About's place (About stays in the menu and the
  // footer). Phone strip: the sections, then the reference pages. Menu: all.
  // Food follows Sports on the phone strip and in the menu only; the laptop
  // row has no room for it (see the fit note below).
  const links = [...front, PIPELINE, LAWS, PRO, GUIDES_LINK];
  const stripLinks = [...front, FOOD, GUIDES_LINK, LAWS, PIPELINE];
  const menuLinks = [
    ...front,
    FOOD,
    GUIDES_LINK,
    PIPELINE,
    LAWS,
    PRO,
    { name: "About", href: "/about" },
  ];
  // At xl the scrolled wordmark leads home, so "Home" leaves the row to
  // keep eleven links fitting; below xl the wordmark is hidden, so Home stays.

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const wordmarkClasses =
    "whitespace-nowrap font-serif font-black leading-none tracking-tight text-ink";

  return (
    <nav
      className="sticky top-0 z-50 border-b border-rule bg-newsprint"
      aria-label="Sections"
    >
      <div className="mx-auto max-w-6xl px-4">
        {/* Laptops and up: equal side slots keep the links centered. The
            left slot holds the wordmark once there is room for it (xl).
            The fit is tight: at xl the eleven links need about 798px of the
            832px between the slots (about +34px of slack), and at lg the
            twelve links with Home leave about +65px at 1024. The side slots
            cannot shrink, because the wordmark is about 143px in a 144px
            slot, so a new link or a longer label means revisiting the link
            padding or tracking. */}
        <div className="hidden items-center lg:flex">
          <div className="w-10 shrink-0 xl:w-36">
            <Link
              href="/"
              aria-label={site.name}
              className={`hidden text-base transition-[opacity,visibility] xl:inline-block ${wordmarkClasses} ${
                scrolled ? "visible opacity-100" : "invisible opacity-0"
              }`}
            >
              <Wordmark />
            </Link>
          </div>
          <ul className="flex min-w-0 flex-1 items-center justify-center">
            {links.map((l) => {
              const active = isActive(l.href);
              return (
                <li key={l.href} className={l.href === "/" ? "xl:hidden" : undefined}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`-mb-px block whitespace-nowrap border-b-2 px-1.5 py-2.5 font-sans text-[0.75rem] font-semibold uppercase tracking-normal text-ink transition-colors hover:text-crimson ${
                      active ? "border-ink" : "border-transparent"
                    }`}
                  >
                    {l.name}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="flex w-10 shrink-0 justify-end xl:w-36">
            <Link
              href="/search"
              className="flex items-center gap-1.5 p-2 text-ink hover:text-crimson"
              aria-label="Search the Wire"
            >
              <SearchIcon />
              <span className="hidden font-sans text-[0.75rem] font-semibold uppercase tracking-wide xl:inline">
                Search
              </span>
            </Link>
          </div>
        </div>

        {/* Phones and tablets */}
        <div className="flex items-stretch lg:hidden">
          <ul className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {stripLinks.map((l) => {
              const active = isActive(l.href);
              return (
                <li key={l.href} className="shrink-0">
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 font-sans text-xs font-semibold uppercase tracking-wide text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-crimson ${
                      active ? "border-ink" : "border-transparent"
                    }`}
                  >
                    {l.name}
                  </Link>
                </li>
              );
            })}
          </ul>
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="min-h-11 shrink-0 border-l border-rule bg-newsprint px-3 font-sans text-xs font-semibold uppercase tracking-wide focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-crimson"
          >
            {open ? "Close" : "More"}
          </button>
        </div>
        {open && (
          <div
            id="mobile-menu"
            className="max-h-[80vh] overflow-y-auto pb-3 lg:hidden"
          >
            <div className="pb-3">
              <SearchForm id="menu-q" compact />
            </div>
            <ul>
              {menuLinks.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`block min-h-11 border-t border-rule py-3 font-sans text-sm font-semibold uppercase tracking-wide ${
                        active ? "text-crimson" : "text-ink"
                      }`}
                    >
                      {l.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}
