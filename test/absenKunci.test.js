import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { squash, has } from "./helpers/sourceText.js";

const view = squash(fs.readFileSync(new URL("../src/views/dashboard/guru/AbsenSantriView.vue", import.meta.url), "utf8"));

test("a recorded row is held: the choices show only before the first record or after Ubah", () => {
  assert.ok(has(view, "const showsChoices = (id) => !statusOf(id) || (canMark.value && editing.value === id && !isLocked(id))"));
  assert.ok(has(view, '@click="editing = s.id">Ubah</button>'));
  assert.ok(has(view, '@click="choose(s.id, null)">Kosongkan</button>'), "clearing is its own button");
});

test("changing to alfa asks; a late child is one tap; the change can be undone or put back", () => {
  assert.ok(has(view, "if (status !== 'alfa' || !before) return true"));
  assert.ok(has(view, "confirmText: 'Ya, jadikan alfa'"));
  assert.ok(has(view, '@click="choose(s.id, \'hadir\')">Sudah datang</button>'));
  assert.ok(has(view, "if (before) offerUndo(santriId, before, status)"), "no undo bar for a first record");
  assert.ok(has(view, "queue(u.id, u.from)"));
  assert.ok(has(view, '@click="restore(s.id)">Kembalikan</button>'));
});
