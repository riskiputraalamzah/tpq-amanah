// Munaqosyah score sheet on the client: same counting as the backend (utils/munaqosyah_score.js), checked against a
// real sheet (no. 298, Gel 2 2026). The template here mirrors the shape the server sends.
import test from "node:test";
import assert from "node:assert/strict";
import { computeResult, partValue, blankEntry, testDaysLabel } from "../src/utils/munaqosyah.js";
import { squash, has } from "./helpers/sourceText.js";
import fs from "node:fs";

const T = {
  pass: { formId: "inti", min: 70 },
  forms: [
    { id: "inti", parts: [{ id: "tajwid", max: 40, mode: "jk" }, { id: "fashohah", max: 40, mode: "jk" }, { id: "suara", max: 10, mode: "k" }, { id: "lagu", max: 10, mode: "k" }] },
    { id: "surat", parts: [{ id: "surat1", max: 50, mode: "jk" }, { id: "surat2", max: 50, mode: "jk" }] },
    { id: "doa", parts: [{ id: "doa", max: 100, mode: "jk" }] },
    { id: "qouly", group: "sholat", parts: [{ id: "tajwid", max: 30, mode: "jk" }, { id: "fashohah", max: 30, mode: "jk" }] },
    { id: "filiyah", group: "sholat", parts: [{ id: "gerakan", max: 40, mode: "items", items: ["a", "b", "c", "d", "e", "f", "g", "h"] }] },
  ],
};

test("same numbers as the paper (298): 54 / 94 / 88 / 56 / 35, sholat 91, belum lulus", () => {
  const e = {
    inti: { done: true, parts: { tajwid: { j: 5, k: 2 }, fashohah: { j: 9, k: 0 }, suara: { k: 1 }, lagu: { k: 1 } } },
    surat: { done: true, parts: { surat1: { k: 3 }, surat2: { k: 3 } } },
    doa: { done: true, parts: { doa: { j: 2, k: 6 } } },
    qouly: { done: true, parts: { tajwid: { k: 3 }, fashohah: { k: 1 } } },
    filiyah: { done: true, parts: { gerakan: { items: { 1: 1, 2: 1, 4: 1, 5: 1, 6: 1 } } } },
  };
  const r = computeResult(T, e);
  assert.deepEqual(r.values, { inti: 54, surat: 94, doa: 88, qouly: 56, filiyah: 35 });
  assert.equal(r.sholat, 91);
  assert.equal(r.passed, false);
  assert.equal(r.complete, true);
  assert.equal(partValue({ max: 40, mode: "jk" }, { j: 20 }), 0, "never below 0");
  const blank = computeResult(T, { inti: blankEntry(T.forms[0]) });
  assert.equal(blank.values.inti, null, "an untouched form is not done");
});

test("test days label", () => {
  assert.equal(testDaysLabel("2026-11-28", "2026-11-29"), "28–29 November 2026");
  assert.equal(testDaysLabel("2026-11-28", ""), "28 November 2026");
  assert.equal(testDaysLabel("", ""), "");
});

test("pages: score entry autosaves and guards leaving; the panel locks scores before the test; routes need the access", () => {
  const sheet = squash(fs.readFileSync(new URL("../src/views/dashboard/munaqosyah/MunaqosyahNilaiView.vue", import.meta.url), "utf8"));
  assert.ok(has(sheet, "onBeforeRouteLeave(leaveOk)"));
  assert.ok(has(sheet, "beforeunload"));
  const panel = squash(fs.readFileSync(new URL("../src/components/munaqosyah/MunaqosyahPanel.vue", import.meta.url), "utf8"));
  assert.ok(has(panel, "d.scoring.reason"));
  assert.ok(has(panel, "<Teleport to=\"body\">"), "sheets are teleported like the page's others");
  const router = squash(fs.readFileSync(new URL("../src/router/index.js", import.meta.url), "utf8"));
  assert.ok(has(router, 'path: "munaqosyah/:id/nilai/:santriId"'));
  assert.ok(has(router, 'feature: "munaqosyah"'));
});

test("public result pages: the phone's status bar takes the page's own top bar colour", async () => {
  const { themeColorFor } = await import("../src/utils/themeColor.js");
  const view = fs.readFileSync(new URL("../src/views/MunaqosyahPublicView.vue", import.meta.url), "utf8");
  for (const path of ["/munaqosyah/abc", "/munaqosyah/hasil/abc"]) assert.equal(themeColorFor(path), "#03291d");
  assert.ok(view.includes("background: #03291d;"));
  assert.equal(themeColorFor("/"), "#03291d");
});

test("konfirmasi susulan: a wali who wrote something can be answered; the reply shows on both wali pages", () => {
  const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  const staff = read("src/components/munaqosyah/MunaqosyahSusulan.vue");
  assert.ok(staff.includes("api.post(`${base()}/susulan/${santriId}/balas`, { text })"));
  assert.ok(staff.includes("const canReply = (r) => !!confirm.value && !!r.retake.answer?.note"));
  assert.ok(staff.includes("copyText(out.text)"), "not linked: the text is copied");
  assert.ok(read("src/components/munaqosyah/MunaqosyahRetake.vue").includes('v-if="retake.reply"'));
  assert.ok(read("src/views/wali/WaliSusulan.vue").includes('v-if="r.reply"'));
});
