// Kartu Prestasi Santri on the screen: the same rules as backend/src/utils/kps.js (criteria, next place, texts),
// so the page can show "Hal. 16" or "Tadarrus Al-Qur'an" the moment a teacher taps, before the server answers.
import { SURAHS, surahName, ayatCount } from './surahs.js'

export const PAGES = 36
export const KINDS = [
  { key: 'jilid', label: 'Jilid' },
  { key: 'quran', label: "Al-Qur'an" },
  { key: 'hafalan', label: 'Hafalan' },
  { key: 'materi', label: 'Materi' },
]
export const KIND_LABEL = { jilid: 'Jilid', quran: "Al-Qur'an", hafalan: 'Hafalan', materi: 'Materi / Kegiatan' }
export const MATERI_CATEGORIES = [
  { key: 'tadarrus', label: 'Tadarrus' },
  { key: 'hafalan', label: 'Hafalan' },
  { key: 'praktek', label: 'Praktek' },
  { key: 'materi', label: 'Kegiatan' },
]
export const MATERI_CATEGORY_LABEL = {
  tadarrus: 'Tadarrus',
  hafalan: 'Hafalan',
  praktek: 'Praktek',
  materi: 'Kegiatan',
}
export const MATERI_TOPIC_PRESETS = [
  { topic: "Tadarrus Al-Qur'an", category: 'tadarrus' },
  { topic: 'Hafalan Surat Pendek', category: 'hafalan' },
  { topic: 'Doa Harian & Hadits', category: 'hafalan' },
  { topic: 'Fasholatan & Wudhu', category: 'praktek' },
  { topic: 'Tajwid Aplikatif', category: 'materi' },
  { topic: "Menulis Arab / Imla'", category: 'praktek' },
  { topic: 'Murojaah & Evaluasi', category: 'hafalan' },
]

// the notes a teacher taps instead of typing (joined with ", ")
export const NOTE_CHIPS = ['Lancar', 'Kurang lancar', 'Mad kurang panjang', 'Dengung kurang', 'Makhroj belum tepat', 'Tajwid perlu diulang', 'Belum hafal']
export const MATERI_NOTE_CHIPS = ['Lancar', 'Aktif & tertib', 'Sudah hafal', 'Perlu latihan di rumah', 'Perlu murojaah', 'Kurang fokus']
export const QUICK_SCORES = [7, 7.5, 8, 8.5, 9, 9.5]

export function inferMateriCategory(topic = '', category = '') {
  const raw = String(category || '').trim().toLowerCase()
  if (MATERI_CATEGORY_LABEL[raw]) return raw
  const text = String(topic || '').toLowerCase()
  if (/tadarr?us|al-?\s*qur'?an|khatam|tilawah/.test(text)) return 'tadarrus'
  if (/hafal|muroja|muraja|surat pendek|doa|hadit[sh]|asmaul/.test(text)) return 'hafalan'
  if (/praktek|praktik|wudhu|wudu|sholat|shalat|fasholatan|adzan|iqomah/.test(text)) return 'praktek'
  return 'materi'
}

export function materiBadgeLabel(t = {}) {
  const cat = inferMateriCategory(t.topic, t.category)
  return MATERI_CATEGORY_LABEL[cat] || 'Kegiatan'
}

const round1 = (n) => Math.round(n * 10) / 10
export const parseScore = (v) => {
  if (v === null || v === undefined || v === '') return null
  const n = typeof v === 'number' ? v : Number(String(v).trim().replace(',', '.'))
  return Number.isFinite(n) ? round1(n) : NaN
}
export const gradeOf = (score) => {
  if (score === null || score === undefined || score === '' || !Number.isFinite(Number(score))) return null
  const n = round1(Number(score))
  return n >= 8.6 ? 'A' : n >= 7.6 ? 'B' : 'C'
}
export const GRADE_RANGE = { A: '8,6 – 10', B: '7,6 – 8,5', C: '≤ 7,5' }
export const scoreText = (n) => (n === null || n === undefined || n === '' ? '' : String(round1(Number(n))).replace('.', ','))

export const normalizeLevel = (value) => {
  const s = String(value ?? '').trim().toLowerCase()
  return ['7', '8', '9', 'marhalah'].includes(s) || s.includes('marhalah') ? '7' : s
}
export const mainKind = (classId) => (normalizeLevel(classId) === '7' ? 'quran' : 'jilid')

const rangeText = (p = {}) => (p.ayatTo && Number(p.ayatTo) !== Number(p.ayatFrom) ? `${p.ayatFrom}-${p.ayatTo}` : `${p.ayatFrom}`)
export function placeText(kind, p = {}) {
  if (!p) return ''
  if (kind === 'materi') {
    const baseTopic = String(p.topic || 'Kegiatan KBM').trim()
    if (p.surah) {
      const name = p.surahName || surahName(p.surah)
      const qText = `QS ${name} ayat ${rangeText(p)}`
      return baseTopic.toLowerCase().includes(String(name || '').toLowerCase()) ? baseTopic : `${baseTopic} · ${qText}`
    }
    return baseTopic
  }
  // "drill": the whole jilid read the same pages together
  if (kind === 'drill') {
    if (p.base === 'quran') return `Drill QS ${p.surahName || surahName(p.surah)} ayat ${rangeText(p)}`
    return `Drill Jilid ${p.jilid} hal. ${p.page}${p.pageTo && Number(p.pageTo) !== Number(p.page) ? `-${p.pageTo}` : ''}`
  }
  if (kind === 'jilid') return `Jilid ${p.jilid} hal. ${p.page}`
  const name = p.surahName || surahName(p.surah)
  return kind === 'hafalan' ? `Hafalan ${name} ayat ${rangeText(p)}` : `QS ${name} ayat ${rangeText(p)}`
}
// the short chip in a row: "Hal. 15" / "Al-Mulk 11"
export function placeChip(kind, p) {
  if (!p) return ''
  if (kind === 'materi') return p.topic || 'Materi'
  if (kind === 'jilid') return `Hal. ${p.page}`
  return `${p.surahName || surahName(p.surah)} ${rangeText(p)}`
}

const JUZ_AMMA_FIRST = 78
function nextSurah(kind, surah) {
  if (kind === 'hafalan' && surah > JUZ_AMMA_FIRST) return surah - 1
  if (kind === 'hafalan' && surah === JUZ_AMMA_FIRST) return null
  return surah < SURAHS.length ? surah + 1 : null
}
export function nextPosition(test) {
  const kind = test.kind
  if (kind === 'jilid') {
    if (test.result !== 'lanjut') return { jilid: String(test.jilid), page: Number(test.page) }
    const page = Number(test.page) + 1
    return page > PAGES ? { jilid: String(test.jilid), page: PAGES, done: true } : { jilid: String(test.jilid), page }
  }
  const surah = Number(test.surah)
  if (test.result !== 'lanjut') return { surah, surahName: surahName(surah), ayatFrom: Number(test.ayatFrom), ayatTo: Number(test.ayatTo) }
  const to = Number(test.ayatTo || test.ayatFrom)
  if (to < ayatCount(surah)) return { surah, surahName: surahName(surah), ayatFrom: to + 1, ayatTo: null }
  const next = nextSurah(kind, surah)
  return next ? { surah: next, surahName: surahName(next), ayatFrom: 1, ayatTo: null } : { surah, surahName: surahName(surah), ayatFrom: to, ayatTo: to, done: true }
}
export function nextText(test) {
  if (test.kind === 'materi') {
    if (test.source === 'journal' && test.result !== 'ulang') return 'mengikuti kegiatan kelas'
    const cat = inferMateriCategory(test.topic, test.category)
    if (test.result === 'ulang') {
      if (cat === 'hafalan') return 'perlu murojaah'
      if (cat === 'tadarrus') return 'perlu diulang'
      return 'perlu latihan'
    }
    if (cat === 'tadarrus') return 'lancar'
    if (cat === 'hafalan') return 'hafal / baik'
    if (cat === 'praktek') return 'baik / tuntas'
    return 'mengikuti dengan baik'
  }
  if (test.kind === 'drill') return test.result === 'ulang' ? 'perlu diulang' : 'lancar'
  const next = nextPosition(test)
  if (next.done) return test.kind === 'jilid' ? `selesai Jilid ${test.jilid}` : test.kind === 'hafalan' ? "hafalan Juz 'Amma selesai" : 'khatam'
  if (test.result !== 'lanjut') return test.kind === 'jilid' ? `mengulang hal. ${test.page}` : `mengulang ayat ${rangeText(test)}`
  if (test.kind === 'jilid') return `lanjut ke hal. ${next.page}`
  return `lanjut ke ${next.surahName} ayat ${next.ayatFrom}`
}

// the place a quick tap uses (null: the teacher sets it first); a child moved up a jilid starts at page 1
export function suggestPlace(kind, entry, classId) {
  if (kind === 'jilid') {
    const level = normalizeLevel(classId)
    if (!entry || !entry.jilid) return null
    if (/^[1-6]$/.test(level) && Number(entry.jilid) < Number(level)) return { jilid: level, page: 1 }
    if (/^[1-6]$/.test(level) && Number(entry.jilid) > Number(level)) return null
    return { jilid: String(entry.jilid), page: Number(entry.page), ...(entry.done ? { done: true } : {}) }
  }
  if (!entry || !entry.surah) return null
  return { surah: Number(entry.surah), surahName: surahName(entry.surah), ayatFrom: Number(entry.ayatFrom), ayatTo: entry.ayatTo ? Number(entry.ayatTo) : null, ...(entry.done ? { done: true } : {}) }
}

const DAYS = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
export const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
export const dayLabel = (iso) => {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00Z`)
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`
}
export const shortDay = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : '')
export const monthLabel = (ym) => (ym ? `${MONTHS_LONG[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : '')
export const SESI = { wave_1: 'Sore', wave_2: 'Malam' }

// a drill's note that only says its result again ("Lancar" under a lancar drill) is not written twice
// A drill the server marked `mergedInto` an own test (same reading) travels with it: one entry on the card
export function mergeDrills(tests = []) {
  const ids = new Set(tests.map((t) => t.id))
  const drills = new Map(tests.filter((t) => t.mergedInto && ids.has(t.mergedInto)).map((t) => [t.mergedInto, t]))
  return tests.filter((t) => !(t.mergedInto && ids.has(t.mergedInto))).map((t) => (drills.has(t.id) ? { ...t, drill: drills.get(t.id) } : t))
}
// the notes of an entry, each once; "Lancar" is not repeated beside a result that says it
export function entryNotes(t) {
  if (!t.drill) return t.notes && !repeatsResult(t) ? t.notes : ''
  const clean = (text) => String(text || '').split(',').map((x) => x.trim()).filter((x) => x && !(t.result !== 'ulang' && x.toLowerCase() === 'lancar')).join(', ')
  return [...new Set([clean(t.drill.notes), clean(t.notes)].filter(Boolean))].join('; ')
}
// "8 B", or both when the own score and the drill's differ
export function entryScore(t) {
  const of = (x) => (x?.grade ? `${x.scoreText} ${x.grade}` : '')
  const own = of(t)
  const drill = of(t.drill)
  if (own && drill && own !== drill) return `${own} · drill ${drill}`
  return own || drill
}
export const entrySigned = (t) => !!t.signed && (!t.drill || !!t.drill.signed)

export const repeatsResult = (t) =>
  (t.kind === 'drill' || t.kind === 'materi') &&
  String(t.notes || '').trim().toLowerCase() === (t.result === 'ulang' ? 'perlu diulang' : 'lancar')
