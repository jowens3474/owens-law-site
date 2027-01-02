// Run with: node --test lib/mississippi-legislature.test.mjs
// Checks the data behind /mississippi-legislature-session-calendar.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  LEGISLATURE,
  LEGISLATURE_PATH,
  NOT_FOUND,
  NO_DEADLINES,
  conveningEvent,
  deadlineView,
  formatTime,
  meetingsByDay,
  notPosted,
} from "./mississippi-legislature.ts";
import { formatDay } from "./central-time.ts";

const { meetings, deadlines } = LEGISLATURE;

const realDate = (iso) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) &&
  new Date(`${iso}T00:00:00Z`).toISOString().startsWith(iso);
const realTime = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

test("dates and times parse", () => {
  const { lastChecked, updated, senateConvenes, houseConvenes, endDate } = LEGISLATURE;
  for (const d of [lastChecked, updated, senateConvenes.date]) assert.ok(realDate(d), d);
  assert.ok(realTime(senateConvenes.time));
  if (houseConvenes) assert.ok(realDate(houseConvenes.date) && realTime(houseConvenes.time));
  if (endDate) assert.ok(realDate(endDate), endDate);
  for (const d of deadlines) assert.ok(realDate(d.date) && d.description, d.date);
  for (const m of meetings) {
    assert.ok(realDate(m.date), m.date);
    assert.ok(realTime(m.start), m.start);
    if (m.end) assert.ok(realTime(m.end) && m.end > m.start, m.date);
    assert.ok(m.room && m.committee, m.date);
    assert.ok(["House", "Senate"].includes(m.chamber));
  }
});

test("weekday names match the dates", () => {
  for (const m of meetings) assert.ok(formatDay(m.date).startsWith(`${m.weekday}, `), m.date);
});

test("meetings and deadlines are in order", () => {
  const keys = meetings.map((m) => `${m.date} ${m.start}`);
  assert.deepEqual(keys, [...keys].sort());
  const dates = deadlines.map((d) => d.date);
  assert.deepEqual(dates, [...dates].sort());
  const days = meetingsByDay(meetings);
  assert.equal(new Set(days.map((d) => d.date)).size, days.length);
  assert.equal(days.flatMap((d) => d.meetings).length, meetings.length);
});

test("times read the way the page writes them", () => {
  assert.equal(formatTime("08:30"), "8:30 a.m.");
  assert.equal(formatTime("12:00"), "noon");
  assert.equal(formatTime("13:00"), "1:00 p.m.");
});

test("with no deadlines, the not-found text shows", () => {
  const view = deadlineView([]);
  assert.equal(view.posted, false);
  assert.equal(view.summary, NOT_FOUND);
  const checked = formatDay(LEGISLATURE.lastChecked, { weekday: false });
  assert.equal(NOT_FOUND, `Not found as of ${checked}`);
  assert.equal(view.text, NO_DEADLINES);
  assert.ok(NO_DEADLINES.startsWith(`Not found. As of ${checked}, `));
  assert.ok(NO_DEADLINES.includes(`no ${LEGISLATURE.year} timetable`));
  assert.ok(notPosted({ ...LEGISLATURE, deadlines: [] }).some((l) => l.includes("deadline")));
});

test("posted deadlines are listed and drop off the missing list", () => {
  const fixture = [
    { date: "2031-02-03", chamber: "House", description: "Example deadline one." },
    { date: "2031-02-10", chamber: "Both chambers", description: "Example deadline two." },
  ];
  const view = deadlineView(fixture);
  assert.equal(view.posted, true);
  assert.deepEqual(
    view.items.map((d) => [d.day, d.chamber, d.description]),
    [
      ["Monday, Feb. 3, 2031", "House", "Example deadline one."],
      ["Monday, Feb. 10, 2031", "Both chambers", "Example deadline two."],
    ],
  );
  const full = {
    ...LEGISLATURE,
    deadlines: fixture,
    endDate: "2031-04-01",
    houseConvenes: { date: "2031-01-07", time: "12:00" },
    billStatusUrl: "https://example.com/menu",
  };
  assert.deepEqual(notPosted(full), []);
});

test("one Event, for the Senate convening", () => {
  const e = conveningEvent(LEGISLATURE, "https://example.com/p");
  assert.equal(e["@type"], "Event");
  const { year, senateConvenes, capitol } = LEGISLATURE;
  assert.equal(e.name, `Mississippi Senate convenes, ${year} legislative session`);
  assert.equal(e.startDate, `${senateConvenes.date}T${senateConvenes.time}:00-06:00`);
  assert.equal(e.eventStatus, "https://schema.org/EventScheduled");
  assert.equal(e.location.address.streetAddress, capitol.street);
  assert.equal(e.organizer.name, "Mississippi Legislature");
});

test("the guide list carries the page, and the laws page links to it", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.equal(LEGISLATURE_PATH, "/mississippi-legislature-session-calendar");
  assert.ok(read("./guides.ts").includes(`href: "${LEGISLATURE_PATH}",`));
  assert.match(read("../app/sitemap.ts"), /\.\.\.GUIDES\.map/);
  assert.ok(read("../app/laws/page.tsx").includes(`href="${LEGISLATURE_PATH}"`));
});
