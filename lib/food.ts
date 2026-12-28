// "Best of Jackson" food section: the /food hub and its Top 10 lists.
//
// Food is a standalone section, like Sports. There is deliberately no Food
// category: categories feed the nav, the footer, the sitemap, the feeds and
// many other lists (see lib/sports.ts).
//
// The content lives in data/food/spots.json (one record per place) and
// data/food/lists.json (the lists and their ranked entries), not in
// lib/posts.ts, because edits there set off the social posting workflows.
// scripts/food-check.mjs validates both files; docs/FOOD-SECTION.md explains
// how to edit them.
import spotsData from "@/data/food/spots.json";
import listsData from "@/data/food/lists.json";

export { directionsUrl } from "./food-core.mjs";

export interface FoodSpot {
  // Permanent once published: readers' checklists are keyed on it.
  id: string;
  name: string;
  area: string;
  address: string;
  status: "open" | "closed";
}

export interface FoodEntry {
  rank: number;
  spot: string; // a FoodSpot id
  knownFor: string;
  jasonsNote: string; // empty until Jason visits
  visited: string | null; // yyyy-mm-dd, or null until Jason visits
}

export interface FoodList {
  slug: string; // becomes /food/<slug>
  title: string;
  seoTitle: string;
  // Replaces STARTER_NOTE on this list's page when the default no longer fits.
  note?: string;
  // Number of entries, when a list is deliberately not ten.
  size?: number;
  entries: FoodEntry[];
}

// An entry joined to its spot, ready to render.
export interface FoodListItem extends FoodEntry {
  place: FoodSpot;
}

export const STARTER_NOTE =
  "Starter picks from local guides. Jason is visiting these spots and will add his own notes.";

const spots = spotsData.spots as FoodSpot[];
const lists = listsData.lists as FoodList[];

// The day the lists last changed, for the sitemap.
export const FOOD_UPDATED: string = listsData.updated;

export function getLists(): FoodList[] {
  return lists;
}

export function getList(slug: string): FoodList | undefined {
  return lists.find((l) => l.slug === slug);
}

export function getSpot(id: string): FoodSpot | undefined {
  return spots.find((s) => s.id === id);
}

// The list's entries in rank order, each with its spot. food-check guarantees
// every entry names a real spot; one that does not is left out.
export function getListItems(list: FoodList): FoodListItem[] {
  return [...list.entries]
    .sort((a, b) => a.rank - b.rank)
    .flatMap((entry) => {
      const place = getSpot(entry.spot);
      return place ? [{ ...entry, place }] : [];
    });
}

// The areas that appear in a list, in the order data/food/lists.json names
// them, for the filter chips.
export function getListAreas(list: FoodList): string[] {
  const used = new Set(getListItems(list).map((item) => item.place.area));
  return listsData.areas.filter((area) => used.has(area));
}

// Every spot that is on at least one list, once each: the "passport".
export function getPassportSpotIds(): string[] {
  return [...new Set(lists.flatMap((l) => getListItems(l).map((i) => i.place.id)))];
}
