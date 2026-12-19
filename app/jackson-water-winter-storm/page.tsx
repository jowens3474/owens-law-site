import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { formatDay } from "@/lib/central-time";
import { WATER_SERVICE } from "@/lib/water-service";
import MoreGuides from "@/app/components/MoreGuides";

const PATH = "/jackson-water-winter-storm";
const TITLE = "Jackson Winter Storm Water: Boil Notices";
const H1 = "Jackson Winter Storm Water Guide: Freezes, Pressure and Boil Notices";
const DEK =
  "What happened to Jackson’s water in the 2021 and 2022 freezes, how to protect your pipes, what to do if pressure drops or a boil notice is issued, and where official updates appear.";

export const metadata: Metadata = {
  title: TITLE,
  description:
    "Jackson, MS winter storm water guide: what happened in the 2021 and 2022 freezes, how to protect pipes, what to do about low pressure and boil water notices, and where to find official updates.",
  alternates: { canonical: PATH },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl(PATH),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
  },
};

const H2 =
  "mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink";
const LINK = "underline hover:text-crimson";
const NOTICES_JXN = "https://jxnwater.com/boil-water-notices/";
const NEWSROOM = "https://jxnwater.com/newsroom/";
const MSDH_SMITHVILLE_NOTICE = "https://msdh.ms.gov/news-events-alerts/water-safety-notices/town-of-smithville";
const MSDH_BPWS = "https://msdh.ms.gov/safe-food-water-and-housing/water-supply/water-safety-notices";
const MSDH_NOTICES = "https://msdh.ms.gov/news-events-alerts/water-safety-notices";
const UPDATE_JAN_15 = "https://jxnwater.com/jxn-water-winter-weather-update-on-operations-monday-january-15/";
const UPDATE_JAN_20 = "https://jxnwater.com/jxn-water-winter-weather-operations-update-january-20-2024/";
const UPDATE_JAN_23 =
  "https://jxnwater.com/jxn-water-winter-weather-operations-update-tuesday-january-23-2024/";

export default function WinterStormWaterPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: H1,
    description: DEK,
    url: absoluteUrl(PATH),
    dateModified: WATER_SERVICE.checked,
    isPartOf: { "@id": absoluteUrl("/#org") },
  };

  const phone = (
    <a
      href={`tel:${WATER_SERVICE.tel}`}
      className="whitespace-nowrap font-bold underline hover:text-crimson"
    >
      {WATER_SERVICE.phone}
    </a>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="border-b border-rule pb-8">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          Jackson Guide · Water
        </p>
        <h1 className="mt-3 font-serif text-5xl font-black leading-[1.02] sm:text-6xl">
          {H1}
        </h1>
        <p className="mt-4 max-w-3xl font-sans text-xl leading-relaxed text-muted">{DEK}</p>
        <p className="mt-3 font-sans text-sm text-muted">
          Last checked: {formatDay(WATER_SERVICE.checked, { weekday: false })}
        </p>
      </header>

      <section className="glow-card mt-8 border border-rule p-6">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          Short answer
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
          <li>
            Freezes cut water pressure in Jackson in February 2021 and December 2022. The
            December 2022 freeze brought a citywide boil water notice.
          </li>
          <li>
            If you get a boil notice, bring water to a rolling boil for at least one minute
            before you drink it, says the state health department.
          </li>
          <li>
            Check{" "}
            <a href={NOTICES_JXN} className={LINK}>
              JXN Water&rsquo;s boil notices page
            </a>{" "}
            for updates, or call {phone} at any time.
          </li>
        </ul>
      </section>

      <div className="mt-12 max-w-3xl space-y-12 font-sans text-base leading-relaxed">
        <section>
          <h2 className={H2}>What happened in the 2021 and 2022 freezes?</h2>
          <div className="space-y-4">
            <p>
              In February 2021, the EPA says, Jackson &ldquo;experienced a system-wide failure
              due to extreme weather conditions that caused pipes to freeze and lose
              pressure.&rdquo; Many areas of the system were without water for several weeks,
              the EPA said in its{" "}
              EPA release on the 2021 freeze.
            </p>
            <p>
              In December 2022, a severe cold snap kept temperatures well below freezing for 48
              hours, the EPA said in its{" "}
              EPA release on the 2022 freeze. The city lost pressure to thousands of customers. A precautionary citywide boil
              water notice followed.
            </p>
            <p>
              Another freeze came in January 2024, when{" "}
              <a href={UPDATE_JAN_20} className={LINK}>
                JXN Water said on Jan. 20
              </a>{" "}
              that 12,000 customers in five zip codes in south and west Jackson were still
              under a boil water notice.
            </p>
            <p>
              Who runs the system today? Read our{" "}
              <Link href="/jxn-water" className={LINK}>
                JXN Water guide
              </Link>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>How do I protect my pipes before a freeze?</h2>
          <div className="space-y-4">
            <p>
              These tips come from JXN Water&rsquo;s{" "}
              <a href={UPDATE_JAN_15} className={LINK}>
                winter weather update
              </a>{" "}
              from a past freeze.
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                Wrap pipes that are close to exterior walls, near windows or in unheated
                basements with pieces of insulation.
              </li>
              <li>Ask a plumber about heat tape for problematic pipes.</li>
              <li>
                Keep your thermostat above 55 degrees, especially when you leave home or go on
                vacation.
              </li>
              <li>
                Keep cabinet doors open that lead to exposed pipes, such as near sinks and
                access doors.
              </li>
            </ul>
            <p>
              <strong>Should I drip my faucets?</strong> In a past{" "}
              <a href={UPDATE_JAN_15} className={LINK}>
                freeze update dated only &ldquo;Monday, January 15,&rdquo;
              </a>{" "}
              JXN Water advised letting a mix of cold and warm water drip. It described a
              slow, steady stream the width of a spaghetti noodle. That, it said, keeps water
              moving and prevents pipes from freezing during very cold temperatures. This is
              advice from that update, not a current advisory.
            </p>
            <p>
              In January 2024 updates, JXN Water gave different advice. On{" "}
              <a href={UPDATE_JAN_20} className={LINK}>
                Jan. 20, 2024
              </a>
              , JXN Water asked customers to close faucets open for freeze protection until
              temperatures dropped below 30 degrees, and then keep just a very small drip. On{" "}
              <a href={UPDATE_JAN_23} className={LINK}>
                Jan. 23, 2024
              </a>
              , it asked them to turn off any dripping faucets after the freeze. These are separately dated updates, not a confirmed change to the Jan. 15 advice.
            </p>
            <p>
              JXN Water says it is not responsible for private plumbing inside a home or
              business. For a burst or frozen pipe, it says to contact a plumber or your
              insurance provider.
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>What if my water pressure drops?</h2>
          <div className="space-y-4">
            <p>
              Call JXN Water at {phone} to report a problem. In a past freeze update, JXN Water
              said boil notices &ldquo;will be issued for any area where the system pressure
              went below 20 psi,&rdquo; and asked everyone to help by minimizing water use. In
              that update, it asked residents with very low pressure or no water to boil water
              before drinking it until further notice. See{" "}
              <a
                href="https://jxnwater.com/surging-water-use-overnight-pipe-breaks-and-private-leaks-causing-low-pressure-and-water-loss-throughout-service-area/"
                className={LINK}
              >
                JXN Water&rsquo;s low-pressure update
              </a>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>What do I do under a boil water notice?</h2>
          <div className="space-y-4">
            <p>
              This is the standard wording in boil water notices from the Mississippi State
              Department of Health (MSDH), for example{" "}
              <a href={MSDH_SMITHVILLE_NOTICE} className={LINK}>
                this Dec. 7, 2026 notice
              </a>
              .
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                Bring water to a rolling boil for at least one minute before consuming it.
              </li>
              <li>
                Do not use ice unless it was made with boiled or bottled water. Do not use tap
                water to prepare drinks or brush teeth.
              </li>
              <li>Use boiled or bottled water to wash fruits and vegetables.</li>
              <li>
                Wash dishes with boiled water or use disposable plates and utensils.
              </li>
              <li>
                Bathe and wash your hands as usual, taking care not to swallow the water.
              </li>
            </ul>
            <p>
              <strong>When the notice is lifted,</strong> MSDH says to flush household faucets
              before using the water for drinking or cooking. It says to discard drinks, ice
              and food prepared while the notice was active, check and replace water filters
              if necessary, and run the dishwasher through a cycle before washing dishes.
            </p>
            <p>
              See which notices are active now on our{" "}
              <Link href="/boil-water-notices" className={LINK}>
                boil-water notices page
              </Link>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>Where do official updates appear?</h2>
          <div className="space-y-4">
            <p>
              <strong>JXN Water.</strong> Its{" "}
              <a href={NEWSROOM} className={LINK}>
                newsroom
              </a>
              ,{" "}
              <a href="https://jxnwater.com/events/" className={LINK}>
                events page
              </a>{" "}
              and{" "}
              <a href={NOTICES_JXN} className={LINK}>
                boil water notices page
              </a>
              . Its{" "}
              <a href="https://jxnwater.com/opt-in/" className={LINK}>
                mailing list
              </a>{" "}
              sends news, events and water tips. JXN Water&rsquo;s sign-up page does not say boil notices are
              included. You can also call {phone} for updates at any time. Its social
              accounts are on{" "}
              <a href="https://www.facebook.com/jxnwater/" className={LINK}>
                JXN Water on Facebook
              </a>
              ,{" "}
              <a href="https://twitter.com/JXNWater" className={LINK}>
                JXN Water on X
              </a>
              ,{" "}
              JXN Water on Instagram,{" "}
              Nextdoor{" "}
              and{" "}
              <a
                href="https://www.youtube.com/channel/UC4bpWcKvxtvirt079yabwtA"
                className={LINK}
              >
                JXN Water on YouTube
              </a>
              .
            </p>
            <p>
              <strong>The state health department.</strong> The{" "}
              <a href={MSDH_NOTICES} className={LINK}>
                MSDH notices list
              </a>
              . MSDH says water systems are responsible for notifying their customers
              directly. Its{" "}
              <a href={MSDH_BPWS} className={LINK}>
                Bureau of Public Water Supply
              </a>{" "}
              is at{" "}
              <a href="tel:+16015767518" className="whitespace-nowrap underline hover:text-crimson">
                601-576-7518
              </a>. MSDH is also on{" "}
              <a href="https://www.facebook.com/HealthyMS" className={LINK}>
                MSDH on Facebook
              </a>
              ,{" "}
              <a href="https://x.com/msdh" className={LINK}>
                MSDH on X
              </a>{" "}
              and{" "}
              MSDH on Instagram.
            </p>
            <p>
              <strong>The City of Jackson.</strong>{" "}
              <a href="https://www.facebook.com/CityofJackson/" className={LINK}>
                City of Jackson on Facebook
              </a>{" "}
              and{" "}
              <a href="https://www.youtube.com/@JacksonPEGNetwork" className={LINK}>
                City of Jackson on YouTube
              </a>
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>Where are the water distribution sites?</h2>
          <div className="space-y-4">
            <p>
              This guide does not list any. In an emergency, check the official channels
              above.
            </p>
          </div>
        </section>
      </div>

      <MoreGuides current="/jackson-water-winter-storm" headingClassName={H2} />

      <p className="mt-12 max-w-3xl border-t border-rule pt-6 font-sans text-sm leading-relaxed text-muted">
        Reporting note: These facts are from the{" "}
        EPA releases linked above, JXN Water&rsquo;s own updates and the{" "}
        <a href={MSDH_NOTICES} className={LINK}>
          Mississippi State Department of Health
        </a>
        . Last checked {formatDay(WATER_SERVICE.checked, { weekday: false })}. JXN Water had
        posted no 2026-27 winter weather advisory when the Wire checked. For account help, see
        our{" "}
        <Link href="/jxn-water" className={LINK}>
          JXN Water guide
        </Link>
        .
      </p>
    </div>
  );
}
