// Run: node test.js — checks the share-link / storage encoding round-trips and rejects bad input.
const assert = require("node:assert");
const { encode, decode } = require("./app.js");
const known = new Set(Array.from({ length: 76 }, (_, i) => String(i + 1)));

const state = new Map([["3", "done"], ["12", "want"], ["7", "done"], ["76", "hide"], ["20", "start"]]);
const text = encode(state);
assert.strictEqual(text, "done=3,7&want=12&hide=76&start=20");
assert.deepStrictEqual(decode(text, known), state);
assert.strictEqual(encode(new Map()), "");
assert.strictEqual(decode("", known).size, 0);
// unknown ids, junk and other params are dropped
assert.deepStrictEqual(decode("done=1,999,abc,-2,<b>&evil=5&want=", known), new Map([["1", "done"]]));
// an id in two lists ends up with the later mark
assert.strictEqual(decode("done=4&hide=4", known).get("4"), "hide");
console.log("ok");

// data sanity: unique ids, valid ranges and factions
const { pack } = require("./app.js");
const { ZONES, DUNGEONS } = require("./data.js");
const all = [...ZONES, ...DUNGEONS];
assert.strictEqual(new Set(all.map((x) => x.id)).size, all.length, "duplicate id in data.js");
for (const x of all) {
  assert.ok(Number.isInteger(x.id) && x.id > 0 && x.id < 10000, `bad id ${x.id}`);
  assert.ok(x.min >= 0 && x.max <= 60 && x.min < x.max, `bad range for ${x.name}`);
  assert.ok(["Alliance", "Horde", "Contested"].includes(x.faction), `bad faction for ${x.name}`);
}
// packing: bars sharing a lane never overlap (short bars also keep room for their label)
for (const items of [ZONES, DUNGEONS]) {
  const { lane, count } = pack(items);
  for (const a of items) for (const b of items) {
    if (a === b || lane.get(a.id) !== lane.get(b.id)) continue;
    const endA = a.max - a.min < 3 ? a.max + 8 : a.max;
    assert.ok(endA <= b.min || b.max <= a.min, `${a.name} overlaps ${b.name}`);
  }
  assert.ok(count >= 1 && count <= Math.max(...lane.values()));
}
console.log("data and packing ok");
