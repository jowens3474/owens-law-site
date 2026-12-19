import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { formatDay } from "@/lib/central-time";
import { WATER_SERVICE } from "@/lib/water-service";
import MoreGuides from "@/app/components/MoreGuides";

const PATH = "/jxn-water";
const TITLE = "JXN Water Bill Pay, Login & Phone Number";
const DEK =
  "Who runs Jackson’s water system, how to pay a JXN Water bill, how to report a leak, how to dispute a bill and where boil-water notices are posted. Taken from JXN Water, the EPA and the state health department.";

export const metadata: Metadata = {
  title: TITLE,
  description:
    "JXN Water bill pay, login and phone number for Jackson, MS: the payment page, the online portal, the 24-hour line to report a leak, billing disputes and help paying.",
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
const H1 = "JXN Water: Pay Your Bill, Report a Problem, Contacts";
const WAYS_TO_PAY = "https://jxnwater.com/ways-to-pay/";

export default function JxnWaterPage() {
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

  const payPhoneLink = (
    <a
      href={`tel:${WATER_SERVICE.payTel}`}
      className="whitespace-nowrap underline hover:text-crimson"
    >
      {WATER_SERVICE.payPhone}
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
            JXN Water runs Jackson&rsquo;s water system. An interim third-party manager
            leads it under a federal court order.
          </li>
          <li>
            Pay at the{" "}
            <a href={WAYS_TO_PAY} className={LINK}>
              JXN Water payment page
            </a>{" "}
            or log in to the customer portal.
          </li>
          <li>
            To report a leak or outage, or to reach customer service, call {phone}. The call
            center is open 24 hours a day.
          </li>
        </ul>
      </section>

      <div className="mt-12 max-w-3xl space-y-12 font-sans text-base leading-relaxed">
        <section>
          <h2 className={H2}>Who runs Jackson&rsquo;s water system now?</h2>
          <div className="space-y-4">
            <p>
              JXN Water does. It is a Mississippi water utility company run by an interim
              third-party manager, Ted Henifin. A federal court order on Nov. 29, 2022,
              authorized him. The order came from U.S. District Judge Henry Wingate, according
              to{" "}
              <a href="https://jxnwater.com/about/" className={LINK}>
                JXN Water
              </a>
              .
            </p>
            <p>
              JXN Water says the manager is an officer of the court and answers to Judge
              Wingate. The{" "}
              <a href="https://jxnwater.com/faq/" className={LINK}>
                JXN Water FAQ
              </a>{" "}
              says so.
            </p>
            <p>
              The{" "}
              EPA{" "}
              says the order was agreed to by the EPA, the Justice Department, the Mississippi
              State Department of Health and the City of Jackson.
            </p>
            <p>
              JXN Water has a plan to move the utility from interim management to a
              community-led, not-for-profit group. It says{" "}
              <a
                href="https://jxnwater.com/a-new-chapter-for-jacksons-water-working-together-toward-long-term-sustainability/"
                className={LINK}
              >
                every step requires court approval
              </a>
              . It also says nothing changes for customers today: service, billing and
              customer care continue as usual.
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>How do I pay my JXN Water bill?</h2>
          <div className="space-y-4">
            <p>
              Start at the official{" "}
              <a href={WAYS_TO_PAY} className={LINK}>
                JXN Water payment page
              </a>
              . It lists every way to pay.
            </p>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong>Online:</strong> pay through the Customer Self-Service Portal.
              </li>
              <li>
                <strong>AutoPay:</strong> have your payment automatically deducted from your
                checking, savings or credit card account each month. Sign up in the JXN Water customer portal.
              </li>
              <li>
                <strong>By phone:</strong> pay by credit or debit card at{" "}
                {payPhoneLink}
                .
              </li>
              <li>
                <strong>By mail:</strong> send it to PO Box 22667, Jackson, MS 39225. Allow up
                to seven business days.
              </li>
              <li>
                <strong>In person:</strong> JXN Water lists alternative payment centers in
                Byram, Clinton, Pearl, Richland, Ridgeland and Jackson, and quick pay kiosks,
                on its{" "}
                <a href={WAYS_TO_PAY} className={LINK}>
                  payment page
                </a>
                .
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className={H2}>Where is the JXN Water login?</h2>
          <div className="space-y-4">
            <p>
              The login is JXN Water&rsquo;s online customer portal. JXN Water&rsquo;s{" "}
              <a href="https://jxnwater.com/my-account/" className={LINK}>
                My Account page
              </a>{" "}
              says you can view current and past bills, make payments, sign up for Auto Pay,
              view payment history, chat with customer service and manage more than one
              account.
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>How do I report a leak or an outage?</h2>
          <div className="space-y-4">
            <p>
              Call {phone}. JXN Water says you can report neighborhood leaks at any time at
              that number. It says its call center is open 24 hours a day, every day of the
              year.
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>What is the JXN Water phone number?</h2>
          <div className="space-y-4">
            <p>
              The 24/7 customer service line is {phone}. Use it to report a problem, ask about
              a bill or set up a payment arrangement.
            </p>
            <p>
              To pay by phone with a card, call the payment line at{" "}
              {payPhoneLink}
              .
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>What if my bill looks wrong?</h2>
          <div className="space-y-4">
            <p>
              JXN Water has a{" "}
              <a href="https://jxnwater.com/appeals/" className={LINK}>
                Bill Dispute Resolution
              </a>{" "}
              procedure. Your account must be in good standing. The appeal must start within 30
              calendar days of the billing date on the disputed bill.
            </p>
            <p>JXN Water lists these reasons you can dispute a bill:</p>
            <ul className="list-disc space-y-1 pl-6">
              <li>Unexpected high usage</li>
              <li>A suspected meter malfunction</li>
              <li>A leak that has been repaired</li>
              <li>Billing errors, such as dates, rates or fees</li>
              <li>A previous payment that was not applied</li>
            </ul>
            <p>
              First, review the bill and call customer service at {phone}. Allow 5 business
              days. If it is not settled, ask for a Customer Service Supervisor. Then submit
              the Appeals Request Form on the appeals page within 10 business days.
            </p>
            <p>
              JXN Water says you should pay the undisputed part of the bill. It says late fees
              and disconnections on the disputed amount are suspended during the review. It
              promises a written decision within 21 business days of receiving the complete
              appeal.
            </p>
          </div>
        </section>

        <section>
          <h2 className={H2}>Is help available paying a water bill?</h2>
          <div className="space-y-4">
            <ul className="list-disc space-y-3 pl-6">
              <li>
                <strong>Payment arrangements.</strong> Call the Customer Care Center at{" "}
                {phone}, says the{" "}
                <a href="https://jxnwater.com/faq/" className={LINK}>
                  JXN Water FAQ on payment arrangements
                </a>
                . On its{" "}
                <a href="https://jxnwater.com/staycurrent/" className={LINK}>
                  Stay Current page
                </a>
                , JXN Water says you must pay 50% of a past-due balance up front if your
                service was disconnected. It says customers whose water is still on must pay 25% of their balance to begin a payment arrangement.
              </li>
              <li>
                <strong>SNAP households.</strong> JXN Water says eligible households that
                receive SNAP benefits and hold the account may get reduced rates. Apply on
                the{" "}
                <a href="https://jxnwater.com/snap/" className={LINK}>
                  JXN Water SNAP rate page
                </a>{" "}
                or call {phone}.
              </li>
              <li>
                <strong>Renters.</strong> JXN Water says renters who believe their landlord is violating their lease and need more support can contact the Mississippi Home Corporation for resources and guidance.
              </li>
              <li>
                <strong>No bill in 60 days?</strong> JXN Water says it is there to help. Use
                the Account Review form on the Stay Current page.
              </li>
            </ul>
          </div>
        </section>

        <section>
          <h2 className={H2}>Where are boil-water notices posted?</h2>
          <div className="space-y-4">
            <p>
              JXN Water posts them on its{" "}
              <a href="https://jxnwater.com/boil-water-notices/" className={LINK}>
                boil water notices page
              </a>
              . Each notice shows the date, the street, the address ranges it covers and the
              approximate number of connections. A list of recently resolved notices follows.
            </p>
            <p>
              The EPA names jxnwater.com as the place for bill payment, customer service,
              sampling data and boil water notices. The state health department keeps its own
              statewide list on its{" "}
              <a href="https://msdh.ms.gov/news-events-alerts/water-safety-notices" className={LINK}>
                water safety notices page
              </a>
              .
            </p>
            <p>
              The Wire also keeps a page of the{" "}
              <Link href="/boil-water-notices" className={LINK}>
                boil-water notices in effect today
              </Link>
              . Planning for cold weather? Read our{" "}
              <Link href="/jackson-water-winter-storm" className={LINK}>
                Jackson winter storm water guide
              </Link>
              .
            </p>
          </div>
        </section>
      </div>

      <MoreGuides current="/jxn-water" headingClassName={H2} />

      <p className="mt-12 max-w-3xl border-t border-rule pt-6 font-sans text-sm leading-relaxed text-muted">
        Reporting note: These facts are from JXN Water&rsquo;s{" "}
        <a href="https://jxnwater.com/about/" className={LINK}>
          About
        </a>
        ,{" "}
        <a href={WAYS_TO_PAY} className={LINK}>
          Ways to Pay
        </a>
        ,{" "}
        <a href="https://jxnwater.com/my-account/" className={LINK}>
          My Account
        </a>
        ,{" "}
        <a href="https://jxnwater.com/appeals/" className={LINK}>
          Appeals
        </a>
        ,{" "}
        <a href="https://jxnwater.com/staycurrent/" className={LINK}>
          Stay Current
        </a>
        ,{" "}
        <a href="https://jxnwater.com/snap/" className={LINK}>
          SNAP
        </a>{" "}
        and{" "}
        <a href="https://jxnwater.com/faq/" className={LINK}>
          FAQ
        </a>{" "}
        pages, the{" "}
        EPA&rsquo;s Jackson drinking water page, and the{" "}
        <a href="https://msdh.ms.gov/news-events-alerts/water-safety-notices" className={LINK}>
          Mississippi State Department of Health
        </a>
        . Last checked {formatDay(WATER_SERVICE.checked, { weekday: false })}. The Wire is
        not JXN Water and cannot access your account. If JXN Water&rsquo;s pages and this one
        differ, JXN Water is right.
      </p>
    </div>
  );
}
