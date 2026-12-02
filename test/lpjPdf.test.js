import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { renderLpj, studentMatrix, teacherMatrix, journalRows, lpjFilename, tanggalPanjang, coverPeriod, schoolYear, JOURNAL_SHEETS } from "../src/utils/lpjPdf.js";
import { parsePath, fitSignature } from "../src/utils/lpjSignature.js";
import { signatureProblems } from "../src/utils/lpjChecklist.js";
import { sampleLpjDocument } from "./fixtures/lpjDocument.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const kop = "data:image/jpeg;base64," + fs.readFileSync(path.join(here, "../public/kop-surat-pdf.jpg")).toString("base64");

// Text drawn on a page, read from jsPDF's page content before compression.
const pageText = (doc, page) => doc.internal.pages[page].join("\n");
const orientation = (doc, page) => {
  const box = doc.getPageInfo(page).pageContext.mediaBox;
  return box.topRightX > box.topRightY ? "L" : "P";
};

const second = () =>
  sampleLpjDocument({ guru: { id: "ella", name: "Ella Nurleila", nik: "1", birthPlace: "Sidoarjo", birthDate: "1999-01-02", address: "x", position: "Guru/Pengajar TPQ" } });
const TITLES = ["SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK", "DAFTAR HADIR SANTRI", "DAFTAR HADIR GURU", "BUKU JURNAL & BERITA ACARA"];
// the title line that tells the covers apart
const COVERS = { PERTANGGUNGJAWABAN: "cover LPJ", SANTRI: "cover santri", "USTADZ / USTADZAH": "cover guru", "JURNAL MENGAJAR": "cover jurnal" };
const pageTitle = (doc, page) => {
  const text = pageText(doc, page);
  const cover = Object.keys(COVERS).find((t) => text.includes(`(${t})`));
  if (cover) return COVERS[cover];
  return TITLES.find((t) => text.includes(`(${t}`)) || "lanjutan";
};
// how many signatures are drawn on a page (each switches the pen to blue ink once)
const inkCount = (doc, page) => (pageText(doc, page).match(/^0\.12\d* 0\.23\d* 0\.56\d* RG$/gm) || []).length;
const SIG = { d: "M20 100 L80 40 L140 110 L200 50 L300 100", w: 340, h: 170 };
const signed = (doc0 = sampleLpjDocument()) => {
  doc0.guru.signature = SIG;
  doc0.tpq.headSignature = SIG;
  return doc0;
};

test("whole TPQ: cover, then the official order 1. SPTJM, 2. santri, 3. guru (one recap), 4. jurnal", () => {
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [sampleLpjDocument(), second()] });
  const pages = doc.getNumberOfPages();
  assert.deepEqual(
    sections.map((s) => `${s.key}${s.guruId ? `:${s.guruId}` : ""}`),
    ["cover", "sptjm:ella", "sptjm:aini", "santri:ella", "santri:aini", "guru", "jurnal:ella", "jurnal:aini"],
    "teachers by name within each part",
  );
  sections.slice(1).forEach((s, i) => assert.equal(s.fromPage, sections[i].toPage + 1, `${s.key} follows on`));
  assert.equal(sections.at(-1).toPage, pages);

  const cover = pageText(doc, 1);
  for (const expected of ["(LAPORAN)", "(PERTANGGUNGJAWABAN)", "(INSENTIF GURU TPQ)", "(Guru Penerima)", "1.  Ella Nurleila", "2.  Ulrotul Aini", "411235151939", "(OKTOBER S/D NOVEMBER 2026)"]) {
    assert.ok(cover.includes(expected), `cover contains ${expected}`);
  }

  const guru = sections.find((s) => s.key === "guru");
  assert.equal(pageTitle(doc, guru.fromPage), "cover guru", "the attendance book has its own cover");
  assert.equal(guru.toPage - guru.fromPage, 2, "then one recap page per month for the whole TPQ");
  for (const s of sections.filter((x) => x.key === "santri")) assert.equal(pageTitle(doc, s.fromPage), "cover santri");
  for (let p = guru.fromPage + 1; p <= guru.toPage; p++) {
    assert.equal(pageTitle(doc, p), "DAFTAR HADIR GURU");
    assert.equal(orientation(doc, p), "L");
    assert.ok(pageText(doc, p).includes("(Ella Nurleila)") && pageText(doc, p).includes("(Ulrotul Aini)"), "both teachers in one table");
  }

  for (const s of sections.filter((x) => x.key === "sptjm")) {
    assert.equal(pageTitle(doc, s.fromPage), "SURAT PERNYATAAN TANGGUNG JAWAB MUTLAK");
    assert.equal(s.toPage, s.fromPage, "SPTJM fits one page");
    assert.equal(orientation(doc, s.fromPage), "P");
  }
  assert.ok(pageText(doc, pages).includes(`(Halaman ${pages} dari ${pages})`), "page numbers run through the whole PDF");
  // covers are full decorated pages (no running footer); every other page has the kop and its page number
  for (let p = 1; p <= pages; p++) {
    const isCover = pageTitle(doc, p).startsWith("cover");
    assert.equal(pageText(doc, p).includes(`(Halaman ${p} dari ${pages})`), !isCover, `footer on page ${p}`);
    if (isCover) assert.equal(orientation(doc, p), "P");
    else assert.ok(pageText(doc, p).includes("Do"), `kop on page ${p}`);
  }
});

test("journal: a cover plus the first 3 sheets from the start of the period, in the paper book's columns", () => {
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [sampleLpjDocument()], scope: "guru" });
  const jurnal = sections.find((s) => s.key === "jurnal");
  assert.equal(pageTitle(doc, jurnal.fromPage), "cover jurnal", "journal cover first");
  assert.equal(orientation(doc, jurnal.fromPage), "P");
  assert.ok(pageText(doc, jurnal.fromPage).includes("(Jilid 6)"), "cover lists the teacher's own class");
  assert.equal(jurnal.toPage - jurnal.fromPage, JOURNAL_SHEETS, "exactly 3 sheets after the cover (the period has more)");
  for (let p = jurnal.fromPage + 1; p <= jurnal.toPage; p++) {
    const text = pageText(doc, p);
    assert.equal(orientation(doc, p), "L");
    assert.ok(text.includes("(BUKU JURNAL & BERITA ACARA)"), `sheet ${p} repeats the title`);
    for (const col of ["Hari/Tgl", "Gel", "Kelas", "Santri", "Jml", "Masuk", "Absen", "Materi Inti", "Materi Penunjang", "Tanda Tangan"]) {
      assert.ok(text.includes(`(${col})`), `column ${col} on sheet ${p}`);
    }
    assert.ok(text.includes("(Mengetahui,)") && text.includes("(Ulrotul Aini)"), `signatures on sheet ${p}`);
  }
  assert.ok(pageText(doc, jurnal.fromPage + 1).includes("1 Okt 2026"), "starts at the first day of the period");
  const lastDay = journalRows(sampleLpjDocument()).filter((r) => r.date).at(-1).date.split("\n")[1];
  assert.equal(lastDay, "12 Nov 2026");
  for (let p = jurnal.fromPage + 1; p <= jurnal.toPage; p++) {
    assert.ok(!pageText(doc, p).includes(`(${lastDay})`), "the end of the period is beyond the 3 sheets, so it was cut");
  }

  const rows = journalRows(sampleLpjDocument());
  assert.deepEqual([rows[0].no, rows[0].date, rows[0].slot, rows[0].level], ["1", "Kamis,\n1 Okt 2026", "Sore", "Jilid 6"]);
  assert.equal(rows[0].material, "Yasin & Tahlil");
  const monday = rows.findIndex((r) => r.date.startsWith("Senin"));
  assert.equal(rows[monday + 1].no, "", "second session of the same day has no day number");
  assert.equal(rows[monday + 1].level, "Jilid 5\n(badal)");
  assert.equal(rows[monday + 1].total, "5");
  assert.equal(Number(rows[monday].present) + Number(rows[monday].absent), Number(rows[monday].total));
  assert.ok(rows.some((r) => r.supporting === "Hafalan doa sehari-hari"), "materi penunjang from the KBM form");
});

test("one teacher: own cover, SPTJM, santri and journal; no TPQ teacher recap", () => {
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [sampleLpjDocument()], scope: "guru" });
  assert.deepEqual(sections.map((s) => s.key), ["cover", "sptjm", "santri", "jurnal"]);
  assert.ok(pageText(doc, 1).includes("(Ulrotul Aini)"));
  const all = Array.from({ length: doc.getNumberOfPages() }, (_, i) => pageTitle(doc, i + 1));
  assert.ok(!all.includes("DAFTAR HADIR GURU"));
  assert.equal(all.filter((t) => t === "DAFTAR HADIR SANTRI").length, 4, "2 months x (Jilid 6 + Jilid 5 badal)");
});

test("SPTJM follows the official wording, the teacher's data and has a materai box", () => {
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [sampleLpjDocument()], scope: "guru" });
  const text = pageText(doc, sections.find((s) => s.key === "sptjm").fromPage);
  for (const expected of [
    "PENERIMA INSENTIF GURU TAMAN PENDIDIKAN AL-QUR",
    "Yang bertanda tangan di bawah ini:",
    "3515164906000004",
    "Sidoarjo, 09 Juni 2000",
    "Jl. Anusapati RT 03 RW 12 Sawotratap",
    "Jl. Kertanegara No. 20 RT 05 RW 11 Sawotratap",
    "Guru/Pengajar TPQ",
    "Dengan ini menyatakan dengan sebenar-benarnya bahwa:",
    "Pemerintah Kabupaten Sidoarjo",
    "Sidoarjo, 30 November 2026",
    "Yang membuat pernyataan,",
    "NIK. 3515164906000004",
    "(Materai)",
    "(10.000)",
  ]) {
    assert.ok(text.includes(expected), `SPTJM contains "${expected}"`);
  }
  for (let n = 1; n <= 5; n++) assert.ok(text.includes(`(${n}.)`), `statement ${n}`);
});

test("missing profile data prints dotted blanks instead of failing", () => {
  const doc0 = sampleLpjDocument({ guru: { id: "x", name: "Guru Baru", nik: "", birthPlace: "", birthDate: "", address: "", position: "Guru/Pengajar TPQ" } });
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [doc0] });
  assert.ok(pageText(doc, sections.find((s) => s.key === "sptjm").fromPage).includes("NIK. .............................."));
});

test("teacher recap: every date of the month, off days greyed, codes and totals per teacher", () => {
  const { label, columns, rows } = teacherMatrix([sampleLpjDocument(), second()], 0);
  assert.equal(label, "Oktober 2026");
  assert.equal(columns.length, 31);
  assert.equal(columns[0].label, "1");
  assert.ok(columns.find((c) => c.date === "2026-10-03").off, "Saturday");
  assert.equal(columns.find((c) => c.date === "2026-10-20").holidayName, "Libur Yayasan");
  assert.deepEqual(rows.map((r) => r.name), ["Ella Nurleila", "Ulrotul Aini"]);
  const aini = rows[1];
  assert.equal(aini.codes[5], "I", "6 Oct: izin");
  assert.equal(aini.codes[2], "", "3 Oct (Saturday) stays empty");
  assert.equal(aini.totals[0] + aini.totals[1], aini.codes.filter(Boolean).length);
});

test("student attendance matrix: one table per class, codes and totals per santri", () => {
  const october = sampleLpjDocument().months[0];
  const groups = studentMatrix(october);
  assert.deepEqual(groups.map((g) => g.level), ["Jilid 5", "Jilid 6"]);
  const jilid6 = groups[1];
  assert.equal(jilid6.columns[0], "Kam\n1", "1 Oct 2026 is a Thursday");
  const row = jilid6.rows.find((r) => r.name === "Ahmad Fauzi");
  assert.equal(row.codes.length, jilid6.columns.length);
  assert.equal(row.totals.reduce((a, b) => a + b, 0), row.codes.filter((c) => c).length, "H+I+S+A = sessions attended");
  assert.ok(jilid6.rows.every((r, i, all) => i === 0 || all[i - 1].name.localeCompare(r.name, "id") <= 0), "sorted by name");
});

test("two sessions of the same class on one day get a slot mark", () => {
  const month = { days: [{ date: "2026-10-05", sessions: [
    { date: "2026-10-05", slotId: "wave_1", level: "Jilid 6", levelKey: "6", students: [{ santriId: "a", name: "A", status: "hadir" }] },
    { date: "2026-10-05", slotId: "wave_2", level: "Jilid 6", levelKey: "6", students: [{ santriId: "a", name: "A", status: "izin" }] },
  ] }] };
  const [group] = studentMatrix(month);
  assert.deepEqual(group.columns, ["Sen\n5 S", "Sen\n5 M"]);
  assert.deepEqual(group.rows[0].codes, ["H", "I"]);
});

test("a month without sessions still gets a clear page", () => {
  const empty = sampleLpjDocument();
  empty.months = [{ ...empty.months[0], days: empty.months[0].days.map((d) => ({ ...d, sessions: [] })) }];
  const { doc } = renderLpj({ jsPDF, autoTable, kop, documents: [empty] });
  const all = Array.from({ length: doc.getNumberOfPages() }, (_, i) => pageText(doc, i + 1)).join("\n");
  assert.ok(all.includes("Tidak ada sesi mengajar dengan absensi santri pada bulan ini."));
  assert.ok(all.includes("Tidak ada sesi mengajar pada periode ini"));
});

test("file names and dates", () => {
  const batch = sampleLpjDocument().batch;
  assert.equal(lpjFilename(batch), "LPJ-Insentif-Lembaga-2026-10_2026-11.pdf");
  assert.equal(lpjFilename(batch, "Ulrotul Aini"), "LPJ-Insentif-Ulrotul-Aini-2026-10_2026-11.pdf");
  assert.equal(lpjFilename({ startPeriod: "2026-10", endPeriod: "2026-10" }, "A/B"), "LPJ-Insentif-AB-2026-10.pdf");
  assert.equal(tanggalPanjang("2026-10-10"), "10 Oktober 2026");
  assert.equal(tanggalPanjang(""), "..............................");
});

test("LPJ Insentif page: admin-only, one-click export and reminders", () => {
  const view = fs.readFileSync(path.join(here, "../src/views/dashboard/admin/LpjInsentifView.vue"), "utf8");
  const router = fs.readFileSync(path.join(here, "../src/router/index.js"), "utf8");
  assert.match(router, /path: "lpj-insentif",[\s\S]*?LpjInsentifView\.vue[\s\S]*?meta: \{ role: "admin" \}/);
  assert.ok(view.includes("api.put(`/lpj/teachers/${guru.id}/syahadah`"), "syahadah is marked once per teacher");
  assert.ok(view.includes("[3, 6, 12]"), "quick 3 / 6 / 12 month choices");
  assert.ok(view.includes("api.get(`/lpj/${selected.value.id}/readiness`"), "readiness per teacher");
  assert.ok(view.includes("api.post(`/lpj/${selected.value.id}/remind`"), "reminders from the admin");
  assert.ok(view.includes("renderLpj({ jsPDF, autoTable, kop, logo, documents, scope })"), "one PDF for the TPQ or one teacher");
  assert.ok(view.includes("exportPdf(readiness.gurus.map((g) => g.id), 'lembaga')"), "the main button builds the TPQ document");
  assert.ok(view.includes("exportPdf([g.id], 'guru')"), "per-teacher export");
  assert.ok(view.includes("fetchImage('/kop-surat-pdf.jpg')"), "kop surat on every page");
  assert.ok(view.includes("loadPdfLibs()"), "jsPDF is loaded only when exporting");
});

test("teachers in an LPJ see their own checklist on the dashboard", () => {
  const card = fs.readFileSync(path.join(here, "../src/components/LpjStatusCard.vue"), "utf8");
  const home = fs.readFileSync(path.join(here, "../src/views/dashboard/DashboardHome.vue"), "utf8");
  assert.ok(home.includes('<LpjStatusCard v-if="isGuru" />'), "only on the teacher dashboard");
  assert.ok(card.includes("api.get('/lpj/me'"), "own data only");
  // v-else-if: after the loading skeleton (utils/cardMemory.js)
  assert.ok(card.includes('v-else-if="status?.batch || status?.kepalaSignatureNeeded"'), "hidden for teachers not in an LPJ (the Kepala TPQ may be asked to sign)");
  assert.ok(card.includes('to="/dashboard/profile"'), "profile link");
  assert.ok(card.includes(':to="attendanceLink(m.period)"') && card.includes(':to="kbmLink(m.first)"'), "each month links to that month");
});

test("signatures: teacher and Kepala TPQ on the journal and both attendance lists, never on the SPTJM", () => {
  const first = signed();
  const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: [first] });
  const range = (key) => {
    const s = sections.find((x) => x.key === key);
    return Array.from({ length: s.toPage - s.fromPage + 1 }, (_, i) => s.fromPage + i);
  };
  for (const p of range("sptjm")) assert.equal(inkCount(doc, p), 0, "the SPTJM is signed by hand");
  for (let p = 1; p <= doc.getNumberOfPages(); p++) {
    if (pageTitle(doc, p).startsWith("cover")) assert.equal(inkCount(doc, p), 0, `no signature on cover ${p}`);
  }
  const santri = range("santri").slice(1);
  assert.equal(santri.reduce((n, p) => n + inkCount(doc, p), 0), 2 * santri.filter((p) => pageText(doc, p).includes("(Mengetahui,)")).length);
  assert.ok(santri.every((p) => inkCount(doc, p) === 2), "every student list: Kepala + teacher");
  for (const p of range("guru").slice(1)) assert.equal(inkCount(doc, p), 2, "one teacher row + the Kepala");

  // journal sheets: one per row plus Kepala and teacher at the foot
  const sheets = range("jurnal").slice(1);
  const rows = journalRows(first);
  let seen = 0;
  for (const p of sheets) {
    const count = inkCount(doc, p) - 2;
    assert.ok(count > 0, `rows signed on sheet ${p}`);
    seen += count;
  }
  const onSheets = sheets.reduce((n, p) => n + (pageText(doc, p).match(/\((Sore|Malam)\) Tj/g) || []).length, 0);
  assert.equal(seen, onSheets, "every journal row carries the teacher's signature");
  assert.ok(seen <= rows.length);
});

test("signatures: without them the documents still print, with empty places", () => {
  const { doc } = renderLpj({ jsPDF, autoTable, kop, documents: [sampleLpjDocument()] });
  for (let p = 1; p <= doc.getNumberOfPages(); p++) assert.equal(inkCount(doc, p), 0);
  const half = sampleLpjDocument();
  half.guru.signature = SIG; // teacher only: the Kepala's places stay empty
  const out = renderLpj({ jsPDF, autoTable, kop, documents: [half] });
  const guru = out.sections.find((s) => s.key === "guru");
  assert.equal(inkCount(out.doc, guru.toPage), 1);
});

test("stored signature paths: M/L/Q/C/Z, absolute or relative, fitted inside their box", () => {
  assert.deepEqual(parsePath("M10 20 L30 40 50 60"), [{ op: "m", c: [10, 20] }, { op: "l", c: [30, 40] }, { op: "l", c: [50, 60] }]);
  assert.deepEqual(parsePath("m10,10 l5-5 z"), [{ op: "m", c: [10, 10] }, { op: "l", c: [15, 5] }, { op: "h", c: [] }]);
  const [, curve] = parsePath("M0 0 Q30 30 60 0");
  assert.deepEqual(curve, { op: "c", c: [20, 20, 40, 20, 60, 0] }, "a quadratic curve as the same cubic one");
  assert.deepEqual(parsePath(""), []);
  assert.equal(fitSignature({ d: "", w: 300, h: 150 }, { x: 0, y: 0, w: 10, h: 5 }), null);
  for (const d of [SIG.d, "M1 1 L2 2 L1 2 L2 1", "M0 0 C100 200 200 -50 340 170 L5 5"]) {
    const box = { x: 20, y: 30, w: 28, h: 8 };
    for (const s of fitSignature({ d, w: 340, h: 170 }, box)) {
      s.c.forEach((v, i) => {
        const [lo, hi] = i % 2 ? [box.y, box.y + box.h] : [box.x, box.x + box.w];
        assert.ok(v >= lo - 0.001 && v <= hi + 0.001, `${d}: ${v} inside ${lo}..${hi}`);
      });
    }
  }
});

test("a big class and many teachers: signatures stay with their table", () => {
  for (const [students, teachers] of [[28, 4], [45, 9]]) {
    const docs = Array.from({ length: teachers }, (_, i) => {
      const d = signed(sampleLpjDocument({ guru: { id: `g${i}`, name: `Guru ${i}`, nik: "1", birthPlace: "S", birthDate: "2000-01-01", address: "x", position: "Guru" } }));
      for (const m of d.months) for (const day of m.days) for (const s of day.sessions) {
        if (s.students.length) s.students = Array.from({ length: students }, (_, n) => ({ santriId: `x${n}`, name: `Santri ${n}`, status: "hadir" }));
      }
      return d;
    });
    const { doc, sections } = renderLpj({ jsPDF, autoTable, kop, documents: docs });
    for (const s of sections.filter((x) => x.key === "santri" || x.key === "guru")) {
      for (let p = s.fromPage + 1; p <= s.toPage; p++) {
        const text = pageText(doc, p);
        if (text.includes("(Mengetahui")) assert.ok(/\((Santri \d+|Guru \d+)\)/.test(text), `page ${p}: the signatures are not alone`);
      }
    }
  }
});

test("cover period and school year", () => {
  assert.equal(coverPeriod({ startPeriod: "2026-10", endPeriod: "2026-12" }), "Oktober s/d Desember 2026");
  assert.equal(coverPeriod({ startPeriod: "2026-10", endPeriod: "2027-03" }), "Oktober 2026 s/d Maret 2027");
  assert.equal(coverPeriod({ startPeriod: "2026-10", endPeriod: "2026-10" }), "Oktober 2026");
  assert.equal(schoolYear({ startPeriod: "2026-10", endPeriod: "2026-12" }), "2026/2027");
  assert.equal(schoolYear({ startPeriod: "2027-01", endPeriod: "2027-06" }), "2026/2027");
  assert.equal(schoolYear({ startPeriod: "2026-04", endPeriod: "2026-09" }), "2025/2026 – 2026/2027");
});

test("before printing: who still has to sign or fill in the KTP name", () => {
  const d = (id, extra = {}, head = SIG) => ({ guru: { id, name: `N ${id}`, displayName: `Ustadz ${id}`, fullName: "Lengkap", signature: SIG, ...extra }, tpq: { headSignature: head } });
  assert.equal(signatureProblems([d("a"), d("b")]), null);
  const found = signatureProblems([d("a", { signature: null }), d("b", { fullName: "" })]);
  assert.deepEqual([found.guruIds, found.kepala], [["a", "b"], false]);
  assert.match(found.message, /Belum punya tanda tangan digital: Ustadz a\./);
  assert.match(found.message, /Nama lengkap sesuai KTP belum diisi: Ustadz b\./);
  const head = signatureProblems([d("a", {}, null)]);
  assert.deepEqual([head.guruIds, head.kepala], [[], true]);
  assert.match(head.message, /Kepala TPQ belum ada/);
});

test("before printing the admin is asked: send the reminder, print anyway or cancel", () => {
  const view = fs.readFileSync(path.join(here, "../src/views/dashboard/admin/LpjInsentifView.vue"), "utf8");
  assert.ok(view.includes("signatureProblems(documents)"), "checked on the data about to be printed");
  assert.ok(view.includes("altText: 'Tetap cetak'"));
  assert.ok(view.includes("only: 'signature'"), "reminder just for the signatures");
  assert.ok(view.includes("fetchImage('/logo-cover.png')"), "logo on the covers");
  const host = fs.readFileSync(path.join(here, "../src/components/DialogHost.vue"), "utf8");
  assert.ok(host.includes("dialogState.altText"), "third button in our own dialog");
});

test("teacher's profile and dashboard ask for the KTP name and the signature", () => {
  const profile = fs.readFileSync(path.join(here, "../src/views/dashboard/guru/ProfileView.vue"), "utf8");
  assert.ok(profile.includes('v-model="form.fullName"') && profile.includes("fullName: form.value.fullName"));
  assert.ok(profile.includes('id="ttd"') && profile.includes('id="ttd-kepala"'), "reminder links land on the box");
  const card = fs.readFileSync(path.join(here, "../src/components/LpjStatusCard.vue"), "utf8");
  assert.ok(card.includes("status.missingSignature") && card.includes("kepalaSignatureNeeded"));
  assert.ok(card.includes("/dashboard/profile#ttd-kepala"));
});
