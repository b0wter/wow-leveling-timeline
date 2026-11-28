// Run: node test.js — checks the share-link / storage encoding round-trips and rejects bad input.
const assert = require("node:assert");
const { encode, decode } = require("./app.js");
const known = new Set(Array.from({ length: 76 }, (_, i) => String(i + 1)));

const state = new Map([["3", "done"], ["12", "want"], ["7", "done"], ["76", "hide"]]);
const text = encode(state);
assert.strictEqual(text, "done=3,7&want=12&hide=76");
assert.deepStrictEqual(decode(text, known), state);
assert.strictEqual(encode(new Map()), "");
assert.strictEqual(decode("", known).size, 0);
// unknown ids, junk and other params are dropped
assert.deepStrictEqual(decode("done=1,999,abc,-2,<b>&evil=5&want=", known), new Map([["1", "done"]]));
// an id in two lists ends up with the later mark
assert.strictEqual(decode("done=4&hide=4", known).get("4"), "hide");
console.log("ok");
