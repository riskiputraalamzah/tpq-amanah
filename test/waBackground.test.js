import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createWaBackground, FOLLOW_MS } from "../src/utils/waBackground.js";

function setup({ statuses = ["sent"], readError = null } = {}) {
  const toasts = [];
  const reads = [];
  const toast = Object.fromEntries(["success", "info", "warning", "error"].map((t) => [t, (m) => toasts.push([t, m])]));
  const jobs = {};
  const wa = createWaBackground({
    jobs,
    toast,
    wait: async () => {},
    readJob: async (id) => {
      reads.push(id);
      if (readError) throw readError;
      return { status: statuses[Math.min(reads.length - 1, statuses.length - 1)], error: "nomor tidak terdaftar" };
    },
  });
  return { wa, toasts, reads };
}
const msg = (request = async () => ({ id: "j1" })) => ({ key: "k", label: "Pengingat WA untuk Ella", request, expiredText: "kedaluwarsa" });

test("answers as soon as it is in the queue; the result comes later as a toast", async () => {
  const { wa, toasts, reads } = setup({ statuses: ["pending", "processing", "sent"] });
  const r = await wa.send(msg());
  assert.equal(r.ok, true);
  assert.equal(wa.of("k").state, "queued");
  assert.match(toasts[0][1], /Ella masuk antrean WhatsApp/);
  await r.done;
  assert.equal(reads.length, 3);
  assert.equal(wa.of("k").state, "sent");
  assert.deepEqual(toasts.map(([t]) => t), ["success", "success"]);
});

test("pressed again while it is on its way: not sent twice; another teacher can be reminded meanwhile", async () => {
  const { wa, toasts } = setup();
  let calls = 0;
  let release;
  const slow = msg(() => { calls += 1; return new Promise((r) => { release = () => r({ id: "j1" }); }); });
  const first = wa.send(slow);
  assert.equal((await wa.send(slow)).busy, true);
  assert.equal((await wa.send({ ...msg(), key: "other", label: "Riski" })).ok, true);
  release();
  await (await first).done;
  assert.equal(calls, 1);
  assert.ok(toasts.some(([t, m]) => t === "info" && /masih diproses/.test(m)));
});

test("failed / expired / refused / no connection: always said, and it can be tried again", async () => {
  for (const [status, text] of [["failed", /nomor tidak terdaftar/], ["expired", /kedaluwarsa/]]) {
    const { wa, toasts } = setup({ statuses: [status] });
    await (await wa.send(msg())).done;
    assert.equal(wa.of("k").state, "failed");
    assert.equal(wa.isBusy("k"), false);
    assert.match(toasts.at(-1)[1], text);
  }
  const { wa, toasts } = setup();
  const refuse = async () => { throw { response: { status: 429, data: { error: "baru saja dikirim" } } }; };
  assert.deepEqual(await wa.send(msg(refuse)), { ok: false, error: "baru saja dikirim" });
  assert.equal(toasts.at(-1)[0], "warning");
  await wa.send(msg(async () => { throw new Error("timeout"); }));
  assert.match(toasts.at(-1)[1], /Cek Antrean/, "no answer may still mean it was written");
  assert.equal((await wa.send(msg())).ok, true);
});

test("a bot that is off: a handful of looks, then said; a lost login stops quietly", async () => {
  const off = setup({ statuses: ["pending"] });
  await (await off.wa.send(msg())).done;
  assert.equal(off.reads.length, FOLLOW_MS.length);
  assert.ok(FOLLOW_MS.length <= 6, "every look is a server run");
  assert.equal(off.wa.of("k").state, "waiting");
  const out = setup({ readError: { response: { status: 401 } } });
  await (await out.wa.send(msg())).done;
  assert.equal(out.reads.length, 1);
});

test("Monitor KBM and the test message use it; nothing polls the bot every few seconds any more", () => {
  const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  const kbm = read("views/dashboard/admin/KbmMonitorView.vue");
  const rem = read("views/dashboard/admin/WaReminderView.vue");
  for (const src of [kbm, rem]) {
    assert.match(src, /useWaBackground\(\)/);
    assert.doesNotMatch(src, /setTimeout|pollTimer/);
  }
  assert.match(kbm, /background: true/, "the pop-up may be closed at once");
  const log = read("views/dashboard/admin/WaLogView.vue");
  for (const s of ["guru:", "pengumuman_guru:", "broadcast:"]) assert.ok(log.includes(s), s);
});
