// Small rules of "Drill bersama" (components/kps/KpsDrill.vue), apart from the screen so they can be tested.

// Where a new drill starts: the pages after the jilid's last drill; before the first one, where most children are.
export function drillStart(base, drills = {}, jilid = '1', positions = []) {
  const key = base === 'quran' ? 'quran' : String(jilid)
  if (drills?.[key]?.next) return drills[key].next
  if (base === 'quran') {
    const p = positions.find((x) => x?.surah)
    return { surah: p?.surah || 1, ayatFrom: p?.ayatFrom || 1, ayatTo: p?.ayatFrom || 1 }
  }
  const pages = positions.filter((x) => x && String(x.jilid) === String(jilid)).map((x) => Number(x.page))
  const page = commonOf(pages, 1)
  return { jilid: String(jilid), page, pageTo: page }
}

// the value most of them have (the first of the most frequent); `none` for an empty list
export function commonOf(values, none) {
  const count = new Map()
  for (const v of values) count.set(v, (count.get(v) || 0) + 1)
  let best = none
  let top = 0
  for (const [v, n] of count) {
    if (n > top) {
      best = v
      top = n
    }
  }
  return best
}

// the note chips live in one text, joined with ", "
const parts = (text) => String(text || '').split(',').map((s) => s.trim()).filter(Boolean)
export const hasChip = (text, chip) => parts(text).some((x) => x.toLowerCase() === chip.toLowerCase())
export function toggleChip(text, chip) {
  const list = parts(text)
  return (hasChip(text, chip) ? list.filter((x) => x.toLowerCase() !== chip.toLowerCase()) : [...list, chip]).join(', ')
}
