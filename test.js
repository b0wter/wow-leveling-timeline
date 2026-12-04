// Run: node test.js — checks the data, lane packing, and the share-link / saved-state formats (incl. bad input).
const assert = require("node:assert");
const { encode, decode, parseLevel, parseStore, serializeStore, pack } = require("./app.js");
const { ZONES, DUNGEONS } = require("./data.js");
const known = new Set([...ZONES, ...DUNGEONS].map((x) => String(x.id)));

// share link round trip
const marks = new Map([["3", "done"], ["12", "want"], ["7", "done"], ["76", "hide"], ["20", "start"]]);
const text = encode(marks, 23);
assert.strictEqual(text, "done=3,7&want=12&hide=76&start=20&lvl=23");
assert.deepStrictEqual(decode(text, known), { marks, level: 23 });
assert.strictEqual(encode(new Map(), null), "");
assert.deepStrictEqual(decode("", known), { marks: new Map(), level: null });
// links from before levels existed still work
assert.deepStrictEqual(decode("done=3", known), { marks: new Map([["3", "done"]]), level: null });
// unknown ids, junk and other params are dropped; an id in two lists gets the later mark
assert.deepStrictEqual(decode("done=1,999,abc,-2,<b>&evil=5&want=", known).marks, new Map([["1", "done"]]));
assert.strictEqual(decode("done=4&hide=4", known).marks.get("4"), "hide");
// levels: only whole numbers 1–60
for (const bad of ["0", "61", "2.5", "-3", "abc", "", null, "1e1x"]) assert.strictEqual(parseLevel(bad), null, `level ${bad}`);
assert.strictEqual(parseLevel("1"), 1);
assert.strictEqual(parseLevel("60"), 60);
assert.strictEqual(decode("lvl=99", known).level, null);

// saved state round trip and validation
const store = { current: 1, chars: [
  { name: "Dwarf Paladin", marks: new Map([["3", "done"]]), level: 12 },
  { name: "Orc Shaman", marks: new Map(), level: null },
] };
assert.deepStrictEqual(parseStore(serializeStore(store), known), store);
for (const bad of [null, "", "{", "[]", "{}", '{"chars":[]}', '{"chars":[1,null,{"name":5,"data":""}]}']) {
  assert.strictEqual(parseStore(bad, known), null, `store ${bad}`);
}
const odd = parseStore(JSON.stringify({ current: 9, chars: [{ name: "  " + "x".repeat(99), data: "done=1&lvl=0" }] }), known);
assert.strictEqual(odd.current, 0);                 // out-of-range current falls back to the first character
assert.strictEqual(odd.chars[0].name.length, 40);   // names are trimmed and capped
assert.strictEqual(odd.chars[0].level, null);
assert.strictEqual(parseStore(JSON.stringify({ chars: [{ name: "", data: "" }] }), known).chars[0].name, "Character");
assert.strictEqual(parseStore(JSON.stringify({ chars: Array(30).fill({ name: "a", data: "" }) }), known).chars.length, 20);

// data sanity: unique ids, valid ranges and factions
const all = [...ZONES, ...DUNGEONS];
assert.strictEqual(known.size, all.length, "duplicate id in data.js");
for (const x of all) {
  assert.ok(Number.isInteger(x.id) && x.id > 0 && x.id < 10000, `bad id ${x.id}`);
  assert.ok(x.min >= 0 && x.max <= 60 && x.min < x.max, `bad range for ${x.name}`);
  assert.ok(["Alliance", "Horde", "Contested"].includes(x.faction), `bad faction for ${x.name}`);
  // optional full range: both or neither, around the core, and wider than it
  if (x.lo != null || x.hi != null) {
    assert.ok(x.lo >= 0 && x.lo <= x.min && x.hi >= x.max && x.hi <= 60 && (x.lo < x.min || x.hi > x.max), `bad lo/hi for ${x.name}`);
  }
}
// packing: bars sharing a lane never overlap (short bars also keep room for their label)
for (const items of [ZONES, DUNGEONS]) {
  const { lane } = pack(items);
  for (const a of items) for (const b of items) {
    if (a === b || lane.get(a.id) !== lane.get(b.id)) continue;
    const endA = Math.max(a.hi ?? a.max, (a.hi ?? a.max) - (a.lo ?? a.min) < 3 ? a.max + 8 : a.max);
    assert.ok(endA <= (b.lo ?? b.min) || (b.hi ?? b.max) <= (a.lo ?? a.min), `${a.name} overlaps ${b.name}`);
  }
}
// continent, location and Wowhead links: only Forever pages (Wowhead's Classic/retail pages differ)
const WH = "https://www.wowhead.com/forever/";
for (const x of all) {
  assert.ok([null, "Eastern Kingdoms", "Kalimdor"].includes(x.continent), `bad continent for ${x.name}`);
  assert.ok(x.location === null || (typeof x.location === "string" && x.location), `bad location for ${x.name}`);
}
for (const x of all) {
  const urls = x.wowhead == null ? [] : typeof x.wowhead === "string" ? [x.wowhead] : x.wowhead.map(([label, url]) => (assert.ok(label), url));
  assert.ok(urls.every((u) => !u.includes("search")), `search link instead of a direct page for ${x.name}`);
  for (const u of urls) assert.ok(u.startsWith(WH), `non-Forever Wowhead link for ${x.name}: ${u}`);
}
console.log("ok");
