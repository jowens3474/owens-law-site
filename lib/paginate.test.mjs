import assert from "node:assert";
import { PAGE_SIZE, pageCountFor, paginate } from "./paginate.ts";

const make = (n) => Array.from({ length: n }, (_, i) => i + 1);

// page size is 30
assert.equal(PAGE_SIZE, 30);

// page count rounds up and is never below 1
assert.equal(pageCountFor(0), 1);
assert.equal(pageCountFor(1), 1);
assert.equal(pageCountFor(30), 1);
assert.equal(pageCountFor(31), 2);
assert.equal(pageCountFor(180), 6);
assert.equal(pageCountFor(181), 7);

// an empty section has one valid empty page
{
  const r = paginate([], 1);
  assert.equal(r.pageCount, 1);
  assert.equal(r.inRange, true);
  assert.deepEqual(r.items, []);
  assert.equal(paginate([], 2).inRange, false);
}

// exactly 30 posts fit on one page
{
  const r = paginate(make(30), 1);
  assert.equal(r.pageCount, 1);
  assert.equal(r.items.length, 30);
  assert.equal(paginate(make(30), 2).inRange, false);
}

// 31 posts spill one onto page 2
{
  const p1 = paginate(make(31), 1);
  const p2 = paginate(make(31), 2);
  assert.equal(p1.pageCount, 2);
  assert.equal(p1.items.length, 30);
  assert.deepEqual(p2.items, [31]);
  assert.equal(p2.inRange, true);
}

// out-of-range pages are flagged and empty
for (const bad of [0, -1, 7, 2.5, NaN]) {
  const r = paginate(make(180), bad);
  assert.equal(r.inRange, false);
  assert.deepEqual(r.items, []);
}
assert.equal(paginate(make(180), 6).items[29], 180);

console.log("paginate: ok");
