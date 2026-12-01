import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LIST_FILTERS, validDates, isToday, isUpcoming, nextDates, matchTab, countsFor, focusDate, sortForTab, awayOn, typeOn, cameDays } from "../src/utils/izinList.js";

const today = "2026-12-02";
const izin = (id, dates, extra = {}) => ({ id, dates, status: "active", createdAt: "2026-11-26T08:00:00Z", ...extra });
const past = izin("past", ["2026-11-27"]);
const now = izin("now", ["2026-12-01", "2026-12-02", "2026-12-03"]);
const next = izin("next", ["2026-12-07"]);
const soon = izin("soon", ["2026-11-30", "2026-12-03"], { createdAt: "2026-11-25T08:00:00Z" });
const gone = izin("gone", ["2026-12-02"], { status: "cancelled", cancelledDates: ["2026-12-02"] });
const part = izin("part", ["2026-12-01", "2026-12-02", "2026-12-03"], { status: "partly_cancelled", cancelledDates: ["2026-12-02", "2026-12-03"] });
const all = [past, now, next, soon, gone, part];
const ids = (tab) => all.filter((x) => matchTab(x, tab, today)).map((x) => x.id);

test("each tab: only today's izin under 'Hari ini', past ones only in 'Semua'", () => {
  assert.equal(LIST_FILTERS[0].value, "today");
  assert.deepEqual(ids("today"), ["now"]);
  assert.deepEqual(ids("upcoming"), ["now", "next", "soon"], "started today and goes on: also upcoming");
  assert.deepEqual(ids("all"), all.map((x) => x.id));
  assert.deepEqual(ids("cancelled"), ["gone", "part"]);
  assert.ok(!isUpcoming(past, today) && !isToday(past, today));
  assert.deepEqual(nextDates(now, today), ["2026-12-03"]);
  assert.ok(!isUpcoming(izin("one", [today]), today), "today only: not upcoming");
});

test("partly cancelled: the days before the cancel still hold; unknown or fully cancelled: none", () => {
  assert.deepEqual(validDates(part), ["2026-12-01"]);
  assert.deepEqual(validDates(gone), []);
  assert.deepEqual(validDates({ status: "partly_cancelled", dates: ["2026-12-01"] }), []);
  // a parent cancels after today's sesi: today stays, so it is still today's izin
  assert.ok(isToday({ status: "partly_cancelled", dates: [today, "2026-12-03"], cancelledDates: ["2026-12-03"] }, today));
});

test("calendar jump and order", () => {
  assert.equal(focusDate(now, today), today);
  assert.equal(focusDate(soon, today), "2026-12-03");
  assert.equal(focusDate(past, today), "2026-11-27");
  assert.equal(focusDate(gone, today), "");
  assert.deepEqual(sortForTab([next, soon], "upcoming", today).map((x) => x.id), ["soon", "next"], "nearest first");
  assert.deepEqual(sortForTab([soon, next], "all", today).map((x) => x.id), ["next", "soon"], "newest record first");
});

test("the page opens on 'Hari ini' and the calendar keeps the held days", () => {
  const view = fs.readFileSync(new URL("../src/views/dashboard/guru/IzinSantriView.vue", import.meta.url), "utf8");
  assert.ok(view.includes("const listStatusFilter = ref('today')"));
  assert.ok(view.includes("const held = validDates(item)"));
});

test("a teacher recorded the child present after all: listed with a mark, not counted", () => {
  const came = izin("came", [today, "2026-12-03"], { teacherDays: { [today]: { status: "hadir", byName: "Ustadz Riski" } } });
  const swapped = izin("swap", [today], { type: "izin", teacherDays: { [today]: { status: "sakit", byName: "Ustadzah Aini" } } });
  assert.ok(matchTab(came, "today", today), "still listed under Hari ini");
  assert.ok(!countsFor(came, "today", today), "not counted");
  assert.ok(countsFor(came, "upcoming", today), "the next day is still izin");
  assert.ok(!awayOn(came, today) && awayOn(came, "2026-12-03"));
  assert.deepEqual(cameDays(came), [{ date: today, status: "hadir", byName: "Ustadz Riski" }]);
  assert.ok(awayOn(swapped, today) && countsFor(swapped, "today", today), "changed to sakit: still away");
  assert.equal(typeOn(swapped, today), "sakit");
  assert.deepEqual(sortForTab([came, now], "today", today).map((x) => x.id), ["now", "came"], "the ones who came go last");
  assert.deepEqual(nextDates(izin("x", ["2026-12-03"], { teacherDays: { "2026-12-03": { status: "hadir" } } }), today), []);
});
