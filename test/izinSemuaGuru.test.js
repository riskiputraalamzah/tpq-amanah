import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const view = fs.readFileSync(new URL("../src/views/dashboard/guru/IzinSantriView.vue", import.meta.url), "utf8");

test("every teacher can open the izin form and choose any santri", () => {
  assert.ok(view.includes("const canCreate = computed(() => santriList.value.length > 0)"));
  assert.ok(view.includes('v-for="c in pickerClassOptions"'), "all jilid in the picker, own first");
  assert.ok(!view.includes("tetap khusus jilid Antum"));
});

test("outside the own jilid: from today, others' izin not replaced, the reason is shown", () => {
  assert.ok(view.includes("outsideSelected.value ? today.value : addDaysIso(today.value, -7)"));
  assert.ok(view.includes("|| pastBlocked || othersBlocked"), "save is switched off");
  assert.ok(view.includes("if (pastBlocked.value || othersBlocked.value) return"));
  assert.ok(view.includes('v-if="pastBlocked"') && view.includes('v-if="othersBlocked"'));
  assert.ok(view.includes("data.teacher.length"), "days a teacher recorded are reported");
  assert.ok(view.includes("} else if (availableDays.value.length) {"), "a new form does not carry old (past) dates over");
});
