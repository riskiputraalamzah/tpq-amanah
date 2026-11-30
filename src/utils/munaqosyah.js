// Munaqosyah score sheets on the client: the same counting as the backend (utils/munaqosyah_score.js), so the score
// moves the moment a teacher taps + / −. The template itself always comes from the server; the server's result is
// the one that is saved.

const count = (v) => Math.min(99, Math.max(0, Math.round(Number(v) || 0)))

export function partDeduction(part, e = {}) {
  if (part.mode === 'jk') return count(e.j) * 3 + count(e.k)
  if (part.mode === 'k') return count(e.k)
  return Object.values(e.items || {}).reduce((s, n) => s + count(n), 0)
}

export function partValue(part, e) {
  return Math.max(0, part.max - partDeduction(part, e))
}

export function formValue(form, entry) {
  if (!entry?.done) return null
  return form.parts.reduce((s, p) => s + partValue(p, entry.parts?.[p.id]), 0)
}

export function computeResult(template, entries = {}) {
  const values = {}
  let doneCount = 0
  for (const f of template.forms) {
    values[f.id] = formValue(f, entries?.[f.id])
    if (values[f.id] != null) doneCount += 1
  }
  const sholatForms = template.forms.filter((f) => f.group === 'sholat')
  const sholat = sholatForms.length && sholatForms.every((f) => values[f.id] != null) ? sholatForms.reduce((s, f) => s + values[f.id], 0) : null
  const decider = values[template.pass.formId]
  return {
    values,
    sholat,
    passed: decider == null ? null : decider >= template.pass.min,
    passMin: template.pass.min,
    doneCount,
    formCount: template.forms.length,
    complete: doneCount === template.forms.length,
  }
}

// An empty entry for a form, shaped like the server's (counts at 0)
export function blankEntry(form) {
  const parts = {}
  for (const p of form.parts) parts[p.id] = p.mode === 'jk' ? { j: 0, k: 0 } : p.mode === 'k' ? { k: 0 } : { items: {} }
  return { done: false, parts, notes: {}, munaqis: '' }
}

export const RESULT_LABEL = { true: 'Lulus', false: 'Belum lulus' }

// Copy text (link or a ready WhatsApp message); falls back to a hidden textarea on older phones
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fallback below */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

// Ready-made messages the teacher copies into WhatsApp
export function groupMessage(title, url) {
  return [
    `Alhamdulillah, hasil *${title}* sudah diumumkan.`,
    'Selamat kepada santri yang lulus 🎉',
    url,
    '',
    'Hasil lengkap setiap santri dikirim ke wali masing-masing.',
  ].join('\n')
}

// before the time: the same link, announcing when the results appear on it
export function groupScheduledMessage(title, url, when) {
  return [
    `Assalamu'alaikum, Bapak/Ibu wali santri.`,
    '',
    `Hasil *${title}* insyaAllah diumumkan pada *${when}* di link berikut:`,
    url,
    '',
    'Halaman akan menampilkan santri yang lulus tepat pada jam tersebut. Hasil lengkap setiap santri dikirim ke wali masing-masing.',
  ].join('\n')
}

// the teacher copies this to a wali the bot cannot reach
export function susulanMessage(title, name, note, advice, url) {
  return [
    "Assalamu'alaikum, Bapak/Ibu.",
    '',
    `Menindaklanjuti hasil *${title}*, ada kesempatan *ujian susulan* untuk ananda *${name}*.`,
    ...(note ? ['', note] : []),
    ...(advice ? ['', `Saran ustadz/ustadzah: ${advice}`] : []),
    '',
    'Mohon konfirmasinya apakah ananda akan ikut:',
    url,
    '',
    'Bila ikut, Bapak/Ibu menandatangani surat pernyataan di portal wali TPQ (masuk dengan nomor WhatsApp). Bila ananda belum tertaut, mintalah kode tautan ke ustadz/ustadzah.',
    '',
    'InsyaAllah kami dampingi persiapannya 🤲',
  ].join('\n')
}

export function personalMessage(title, name, passed, url) {
  return [
    "Assalamu'alaikum, Bapak/Ibu.",
    '',
    `Hasil *${title}* ananda *${name}*: ${passed ? '*LULUS* 🎉' : '*belum lulus*'}.`,
    `Rincian nilai: ${url}`,
    ...(passed ? [] : ['', 'InsyaAllah bisa mengikuti munaqosyah berikutnya. Tetap semangat belajar 🤲']),
  ].join('\n')
}

// "28–29 November 2026" / "28 November 2026"
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export function testDaysLabel(from, to) {
  if (!from) return ''
  const [y1, m1, d1] = from.split('-').map(Number)
  if (!to) return `${d1} ${MONTHS[m1 - 1]} ${y1}`
  const [y2, m2, d2] = to.split('-').map(Number)
  if (y1 === y2 && m1 === m2) return `${d1}–${d2} ${MONTHS[m1 - 1]} ${y1}`
  return `${d1} ${MONTHS[m1 - 1]}${y1 !== y2 ? ` ${y1}` : ''} – ${d2} ${MONTHS[m2 - 1]} ${y2}`
}
