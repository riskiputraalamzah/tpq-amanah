import test from "node:test";
import assert from "node:assert/strict";
import { usePjFx, PJ_TIMES, PJ_HOLD_MS } from "../src/composables/usePjFx.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fx = usePjFx();

test("holding shows the captions in order; letting go early goes back to nothing, with a hint", async () => {
  assert.equal(PJ_HOLD_MS, 1800);
  fx.holding(0.1);
  assert.deepEqual([fx.state.phase, fx.state.headline], ["holding", "Bismillah…"]);
  fx.holding(0.5);
  assert.equal(fx.state.headline, "Tahan terus…");
  fx.holding(0.9);
  assert.equal(fx.state.headline, "Sedikit lagi!");
  fx.release();
  assert.equal(fx.state.phase, "back");
  await wait(PJ_TIMES.back + 150);
  assert.deepEqual([fx.state.phase, fx.state.early, fx.active()], ["idle", true, false]);
  await wait(1400);
  assert.equal(fx.state.early, false);
});

test("success: flash, then the seal with the sesi and the time; a tap closes and whoever waited is told", async () => {
  fx.holding(1);
  fx.waiting("Membuka absen…");
  fx.release(); // the finger lifts after the hold is complete: nothing is undone
  fx.dismiss(); // nor can a tap close it while saving
  assert.equal(fx.state.phase, "waiting");
  let told = false;
  const done = fx.win({ headline: "Selamat bertugas", detail: "PJ", seal: true, slotLabel: "Sore" }).then(() => (told = true));
  assert.deepEqual([fx.state.phase, fx.state.headline], ["win", "Alhamdulillah!"]);
  await wait(PJ_TIMES.flash + 80);
  assert.deepEqual([fx.state.phase, fx.state.headline, fx.state.seal, fx.state.slotLabel], ["sealed", "Selamat bertugas", true, "Sore"]);
  assert.match(fx.state.time, /^\d\d\.\d\d$/);
  assert.equal(told, false);
  fx.dismiss();
  await done;
  assert.deepEqual([told, fx.state.phase], [true, "idle"]);
  await fx.closed(); // nothing active: resolves at once
});

test("a refusal shows the reason and closes by itself; no celebration", async () => {
  fx.holding(1);
  fx.waiting("Membuka absen…");
  fx.fail("Sesi belum dimulai");
  assert.deepEqual([fx.state.phase, fx.state.detail, fx.state.seal], ["fail", "Sesi belum dimulai", false]);
  fx.holding(0.3); // not restarted under the message
  assert.equal(fx.state.phase, "fail");
  await fx.closed();
  assert.equal(fx.state.phase, "idle");
});
