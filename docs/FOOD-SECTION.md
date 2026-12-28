# The food section: Best of Jackson

The food section is the `/food` hub and three Top 10 lists: `/food/coffee`,
`/food/restaurants` and `/food/burgers`. `/best-of` redirects to `/food`.

Everything a reader sees comes from two files:

- `data/food/spots.json`: one record per place (name, area, address, status).
- `data/food/lists.json`: the lists, and each list's ranked entries.

A place is stored once, even when it is on two lists. Brent's Drugs and
Hal & Mal's are on both Restaurants and Burgers.

After any edit, run:

```bash
npm run food:check
```

It prints `food-check: OK`, or a plain sentence for each problem. `npm test`
runs the same checks.

## The one rule: never change a spot's `id`

Readers' "Tried It" checkmarks are saved in their own browsers, keyed on the
spot `id` (for example `native-coffee`). If an `id` changes, every reader
loses that checkmark. Renaming a place is fine: change `name`, leave `id`.

## Reorder a list

In `data/food/lists.json`, find the list and change the `rank` numbers. Each
list needs ranks 1 through 10, each used once. The page sorts by `rank`, so
the order of the entries in the file does not matter, but keeping them in
rank order makes the file easier to read.

## Swap a spot

1. If the new place is not in `data/food/spots.json`, add it (see below).
2. In `data/food/lists.json`, find the entry to replace. Change its `spot` to
   the new place's `id`, rewrite `knownFor`, and reset `jasonsNote` to `""`
   and `visited` to `null`.
3. Leave the old place in `spots.json`. It costs nothing, and readers who
   tried it keep their checkmark if it returns.

## Add a spot

Add a record to `data/food/spots.json`:

```json
{
  "id": "new-place",
  "name": "New Place",
  "area": "Fondren",
  "address": "123 Example St, Jackson, MS 39216",
  "status": "open"
}
```

- `id`: lowercase letters, numbers and hyphens. Never reused, never changed.
- `area`: must match one of the names in `areas` at the top of
  `data/food/lists.json`, letter for letter. To use a new neighborhood, add
  it to `areas` first. The filter chips appear in the order `areas` lists
  them.
- `address`: the full street address. The Directions link searches Google
  Maps for the name plus this address.

A spot shows on the site only once a list entry points to it.

## Add Jason's note

In the entry on the list (not in `spots.json`), fill in `jasonsNote` and,
if you want the date shown, `visited`:

```json
{
  "rank": 1,
  "spot": "native-coffee",
  "knownFor": "Belhaven coffee shop in a former service station.",
  "jasonsNote": "Get the cortado and sit outside.",
  "visited": "2027-01-09"
}
```

The note appears under a "Jason's note" label. `visited` is `null` or a date
written `yyyy-mm-dd`. A place on two lists has a separate note on each.

## Mark a place closed

Set `"status": "closed"` on the spot. It stays on its lists with a "Closed"
label until it is swapped out.

## The line under each list's title

By default a list page says: "Starter picks from local guides. Jason is
visiting these spots and will add his own notes." To say something else on
one list, give that list a `note`. The coffee list has one, because Jason
picked its top four. Once a list is all Jason's own ranking, change its
`note` to say so.

## The `updated` date

`updated` at the top of `data/food/lists.json` is the day the lists last
changed. The sitemap reports it to search engines. Set it to the day of the
edit whenever a list changes.

## A list that is not ten long

Lists are ten entries unless the list sets `"size"`, for example
`"size": 5`. Ranks then run from 1 to that number.

## Add a list

Add a list to `lists` in `data/food/lists.json` with a `slug`, `title`,
`seoTitle` and `entries`. The page `/food/<slug>`, the hub card, the sitemap
entry and the llms.txt line all follow from the data. One thing does not:
the hub's description (`DEK` in `app/food/page.tsx`) names the lists in
words ("coffee, restaurants and burgers"), so add the new one there.

## Tests that follow the data

`lib/food.test.mjs` checks one piece of real content: that the coffee list
opens with Jason's top four in his order. If Jason changes that order,
change the test with it. The other tests use a made-up dataset, so adding,
swapping or reordering spots does not break them.

## Where the code is

- `lib/food.ts`: loads the two files for the pages.
- `lib/food-core.mjs`: the directions link and the checklist format.
- `scripts/food-check.mjs`: the validator. `lib/food.test.mjs`: its tests.
- `app/food/page.tsx`: the hub. `app/food/[list]/page.tsx`: a list page.
- `app/food/components/TriedChecklist.tsx`: the Tried It toggle, count and
  progress bar. The checklist is saved in the reader's browser under
  `jw_food_tried_v1`; nothing is sent to a server.
- `app/food/components/AreaFilter.tsx`: the neighborhood chips.

Food is not a news category. Do not add it to `categories` in `lib/site.ts`
or to the laptop nav row in `app/components/NavBar.tsx`.
