import test from "node:test";
import assert from "node:assert/strict";
import { mergeDrills, entryNotes, entryScore, entrySigned } from "../src/utils/kps.js";

const own = { id: "o", kind: "jilid", result: "lanjut", notes: "", grade: null, signed: false };
const drill = { id: "d", kind: "drill", result: "lanjut", notes: "Lancar", grade: "B", scoreText: "8", mergedInto: "o", signed: false };

test("the card shows one entry for a drill and the own test of the same reading", () => {
  const [entry, ...rest] = mergeDrills([drill, own]);
  assert.equal(rest.length, 0);
  assert.deepEqual([entry.id, entry.drill.id], ["o", "d"]);
  assert.equal(entryScore(entry), "8 B");
  assert.equal(entryNotes(entry), "", "Lancar is already said");
  assert.equal(entryNotes({ ...entry, drill: { ...drill, notes: "Lancar, Dengung kurang" } }), "Dengung kurang");
  assert.equal(entryScore({ ...entry, grade: "A", scoreText: "9" }), "9 A · drill 8 B");
  assert.equal(entrySigned({ ...entry, signed: true }), false);
  assert.equal(entrySigned({ ...entry, signed: true, drill: { ...drill, signed: true } }), true);
});

test("a drill on its own, or whose own test is not there, stays", () => {
  assert.equal(mergeDrills([{ ...drill, mergedInto: undefined }, own]).length, 2);
  assert.equal(mergeDrills([drill]).length, 1);
  assert.equal(entryNotes({ ...drill }), "", "a lone drill whose note only repeats the result");
});
