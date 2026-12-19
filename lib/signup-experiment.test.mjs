import assert from "node:assert";
import {
  briefSignupAfter,
  isSocialArrival,
  shouldShowBar,
} from "./signup-experiment.ts";

const ref = (host, path = "/") => ["https", "//" + host + path].join(":");

// briefs with four or more items get the box after item 2
{
  assert.strictEqual(briefSignupAfter(3), null);
  assert.strictEqual(briefSignupAfter(0), null);
  assert.strictEqual(briefSignupAfter(4), 2);
  assert.strictEqual(briefSignupAfter(9), 2);
}

const arrive = (search, referrer) => isSocialArrival({ search, referrer });

// fbclid marks a social arrival
{
  assert.strictEqual(arrive("?fbclid=abc", ""), true);
}

// utm_source matches case-insensitively and exactly
{
  assert.strictEqual(arrive("?utm_source=Facebook", ""), true);
  assert.strictEqual(arrive("?utm_source=FB", ""), true);
  assert.strictEqual(arrive("?utm_source=threads", ""), true);
  assert.strictEqual(arrive("?utm_source=newsletter", ""), false);
  assert.strictEqual(arrive("?utm_source=facebookish", ""), false);
}

// social referrers count, including the Facebook app
{
  assert.strictEqual(arrive("", ref("m.facebook.com")), true);
  assert.strictEqual(arrive("", ref("l.facebook.com", "/l.php?u=x")), true);
  assert.strictEqual(arrive("", ref("www.instagram.com")), true);
  assert.strictEqual(arrive("", ref("www.threads.net")), true);
  assert.strictEqual(arrive("", "android-app://com.facebook.katana"), true);
}

// other and empty referrers do not count
{
  assert.strictEqual(arrive("", "https://www.google.com/"), false);
  assert.strictEqual(arrive("", ref("notfacebook.com")), false);
  assert.strictEqual(arrive("", ""), false);
  assert.strictEqual(arrive("", "not a url"), false);
}

const DAY = 24 * 60 * 60 * 1000;
const now = 1_800_000_000_000;
const base = {
  social: true,
  subscribed: false,
  dismissedAt: null,
  now,
  scrolledFraction: 0.5,
};

// the bar shows for a social, unsubscribed, undismissed reader
{
  assert.strictEqual(shouldShowBar(base), true);
}

// non-social readers never see the bar
{
  assert.strictEqual(shouldShowBar({ ...base, social: false }), false);
}

// subscribed readers never see the bar
{
  assert.strictEqual(shouldShowBar({ ...base, subscribed: true }), false);
}

// a dismissal lasts 14 days
{
  assert.strictEqual(
    shouldShowBar({ ...base, dismissedAt: now - 13 * DAY }),
    false,
  );
  assert.strictEqual(
    shouldShowBar({ ...base, dismissedAt: now - 15 * DAY }),
    true,
  );
}

// the bar waits for 40 percent of the story
{
  assert.strictEqual(shouldShowBar({ ...base, scrolledFraction: 0.39 }), false);
  assert.strictEqual(shouldShowBar({ ...base, scrolledFraction: 0.4 }), true);
}
