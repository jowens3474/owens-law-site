import { test } from "node:test";
import assert from "node:assert/strict";
import {
  briefSignupAfter,
  isSocialArrival,
  shouldShowBar,
} from "./signup-experiment.ts";

test("briefs with four or more items get the box after item 2", () => {
  assert.equal(briefSignupAfter(3), null);
  assert.equal(briefSignupAfter(0), null);
  assert.equal(briefSignupAfter(4), 2);
  assert.equal(briefSignupAfter(9), 2);
});

const arrive = (search, referrer) => isSocialArrival({ search, referrer });

test("fbclid marks a social arrival", () => {
  assert.equal(arrive("?fbclid=abc", ""), true);
});

test("utm_source matches case-insensitively and exactly", () => {
  assert.equal(arrive("?utm_source=Facebook", ""), true);
  assert.equal(arrive("?utm_source=FB", ""), true);
  assert.equal(arrive("?utm_source=threads", ""), true);
  assert.equal(arrive("?utm_source=newsletter", ""), false);
  assert.equal(arrive("?utm_source=facebookish", ""), false);
});

test("social referrers count, including the Facebook app", () => {
  assert.equal(arrive("", "https://m.facebook.com/"), true);
  assert.equal(arrive("", "https://l.facebook.com/l.php?u=x"), true);
  assert.equal(arrive("", "https://www.instagram.com/"), true);
  assert.equal(arrive("", "https://www.threads.net/"), true);
  assert.equal(arrive("", "android-app://com.facebook.katana"), true);
});

test("other and empty referrers do not count", () => {
  assert.equal(arrive("", "https://www.google.com/"), false);
  assert.equal(arrive("", "https://notfacebook.com/"), false);
  assert.equal(arrive("", ""), false);
  assert.equal(arrive("", "not a url"), false);
});

const DAY = 24 * 60 * 60 * 1000;
const now = 1_800_000_000_000;
const base = {
  social: true,
  subscribed: false,
  dismissedAt: null,
  now,
  scrolledFraction: 0.5,
};

test("the bar shows for a social, unsubscribed, undismissed reader", () => {
  assert.equal(shouldShowBar(base), true);
});

test("non-social readers never see the bar", () => {
  assert.equal(shouldShowBar({ ...base, social: false }), false);
});

test("subscribed readers never see the bar", () => {
  assert.equal(shouldShowBar({ ...base, subscribed: true }), false);
});

test("a dismissal lasts 14 days", () => {
  assert.equal(shouldShowBar({ ...base, dismissedAt: now - 13 * DAY }), false);
  assert.equal(shouldShowBar({ ...base, dismissedAt: now - 15 * DAY }), true);
});

test("the bar waits for 40 percent of the story", () => {
  assert.equal(shouldShowBar({ ...base, scrolledFraction: 0.39 }), false);
  assert.equal(shouldShowBar({ ...base, scrolledFraction: 0.4 }), true);
});
