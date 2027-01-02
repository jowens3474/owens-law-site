// Run with: node --test lib/jackson-state-football.test.mjs
// Checks the data behind /jackson-state-football-schedule.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  JSU_FOOTBALL,
  JSU_FOOTBALL_PATH,
  announcementStatus,
  formatResult,
  isJsuFootballPost,
  seasonRecord,
  sportsEvents,
  unannounced,
} from "./jackson-state-football.ts";

const { games } = JSU_FOOTBALL;
const count = (f) => games.filter(f).length;

test("11 Saturdays in 2027, in order", () => {
  assert.equal(JSU_FOOTBALL.season, 2027);
  assert.equal(games.length, 11);
  for (const g of games) {
    assert.match(g.date, /^2027-\d{2}-\d{2}$/);
    assert.equal(new Date(`${g.date}T00:00:00Z`).getUTCDay(), 6, g.date);
    assert.ok(g.opponent && g.city, g.date);
  }
  const dates = games.map((g) => g.date);
  assert.deepEqual(dates, [...new Set(dates)].sort());
});

test("six home, four away, one neutral, eight conference games", () => {
  assert.equal(count((g) => g.site === "home"), 6);
  assert.equal(count((g) => g.site === "away"), 4);
  assert.equal(count((g) => g.site === "neutral"), 1);
  assert.equal(count((g) => g.conference), 8);
});

test("the stadium is named only for the three games JSU names it for", () => {
  assert.deepEqual(
    games.filter((g) => g.venue).map((g) => g.date),
    ["2027-08-28", "2027-09-18", "2027-10-30"],
  );
});

// The schedule with nothing announced, whatever the live data holds by now.
const open = games.map((g) => ({ ...g, kickoff: null, tv: null, result: null }));

test("status lines before and after an announcement", () => {
  assert.equal(seasonRecord(open), "0-0");
  assert.equal(announcementStatus(open), "Kickoff times and TV are not announced yet.");
  assert.deepEqual(unannounced(open), [
    "Kickoff times for all 11 games.",
    "TV or streaming for all 11 games.",
  ]);
  const first = { ...open[0], kickoff: "6 p.m.", tv: "ESPN+", result: { us: 31, them: 14 } };
  const updated = [first, ...open.slice(1)];
  assert.equal(formatResult(updated[0].result), "W 31-14");
  assert.equal(seasonRecord(updated), "1-0");
  assert.equal(announcementStatus(updated), "Some kickoff times or TV listings are not announced yet.");
  assert.deepEqual(unannounced(updated), [
    "Kickoff times for 10 of 11 games.",
    "TV or streaming for 10 of 11 games.",
  ]);
});

test("results and announcements follow the data once entered", () => {
  assert.equal(formatResult({ us: 31, them: 14 }), "W 31-14");
  assert.equal(formatResult({ us: 10, them: 17 }), "L 10-17");
  assert.equal(formatResult(null), "Not played");
  const done = games.map((g) => ({ ...g, kickoff: "6 p.m.", tv: "X", result: { us: 2, them: 1 } }));
  assert.equal(seasonRecord(done), "11-0");
  assert.deepEqual(unannounced(done), []);
  assert.equal(announcementStatus([done[0], open[1]]),"Some kickoff times or TV listings are not announced yet.");
});

test("each game builds a SportsEvent with the sides the right way round", () => {
  const events = sportsEvents(JSU_FOOTBALL, "https://example.com/p");
  assert.equal(events.length, games.length);
  events.forEach((e, i) => {
    const g = games[i];
    assert.equal(e["@type"], "SportsEvent");
    assert.equal(e.startDate, g.date);
    assert.equal(e.sport, "American Football");
    assert.equal(e.eventStatus, "https://schema.org/EventScheduled");
    assert.ok(e.name.includes(g.opponent));
    assert.ok(e.location.address.addressLocality);
    assert.match(e.location.address.addressRegion, /^[A-Z]{2}$/);
    assert.equal("offers" in e, false);
    if (g.site === "home") assert.equal(e.homeTeam.name, "Jackson State");
    if (g.site === "away") assert.equal(e.homeTeam.name, g.opponent);
    if (g.site === "neutral") {
      assert.equal("homeTeam" in e, false);
      assert.deepEqual(e.competitor.map((t) => t.name), ["Jackson State", g.opponent]);
    }
    assert.doesNotThrow(() => JSON.parse(JSON.stringify(e)));
  });
  assert.equal(events[0].name, "Jackson State vs. Tennessee State (Hope Credit Union Classic)");
  assert.equal(events[1].name, "Jackson State at Southern");
});

test("only Jackson State football stories get the schedule link", () => {
  const post = (slug, title, tags) => ({ slug, title, tags });
  assert.equal(
    isJsuFootballPost(
      post(
        "jackson-state-2027-football-schedule-six-home-games-tickets",
        "Jackson State Sets 2027 Football Schedule: Six Home Dates at The Vet as Season Tickets Go on Sale",
        ["sports-ms-college"],
      ),
    ),
    true,
  );
  assert.equal(isJsuFootballPost(post("tc-taylor-staff", "T.C. Taylor Rebuilds a Staff")), true);
  assert.equal(isJsuFootballPost(post("jsu-budget", "Jackson State's Budget Gets a Look")), false);
  assert.equal(isJsuFootballPost(post("ole-miss-football", "Ole Miss Football Adds a Coach")), false);
});

test("the guide list carries the page, and the sitemap reads the guide list", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  assert.ok(read("./guides.ts").includes(`href: "${JSU_FOOTBALL_PATH}",`));
  assert.match(read("../app/sitemap.ts"), /\.\.\.GUIDES\.map/);
});
