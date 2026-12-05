// "Isi dari tes": one journal line out of the reading tests of a KBM, e.g. "Baca Tartil Jilid 6 hal 32–33".
// The teacher's own words are never replaced: the line is added, and only a line this button wrote before is renewed.

// [24, 32, 33] -> "24, 32–33"
export function pageRanges(pages) {
  const list = [...new Set(pages.map(Number).filter(Number.isFinite))].sort((a, b) => a - b)
  const out = []
  for (let i = 0; i < list.length; i += 1) {
    let j = i
    while (list[j + 1] === list[j] + 1) j += 1
    out.push(j === i ? String(list[i]) : `${list[i]}–${list[j]}`)
    i = j
  }
  return out.join(', ')
}

// tests: the test rows of the children of this KBM ({ kind, jilid, page, surah, surahName, ayatFrom, ayatTo })
export function journalFromTests(tests = []) {
  const parts = []
  const jilid = new Map()
  const quran = new Map()
  const hafalan = new Map()
  const drillJilid = new Map()
  const drillQuran = new Map()
  const materis = new Set()
  for (const t of tests) {
    if (t.kind === 'materi') {
      const topic = String(t.topic || '').trim()
      if (topic) materis.add(t.surah && t.surahName ? `${topic} (${t.surahName} ayat ${t.ayatFrom === (t.ayatTo || t.ayatFrom) ? t.ayatFrom : `${t.ayatFrom}–${t.ayatTo}`})` : topic)
    } else if (t.kind === 'drill' && t.base === 'quran') {
      drillQuran.set(`${t.surah}:${t.ayatFrom}:${t.ayatTo}`, `${t.surahName} ayat ${t.ayatFrom === (t.ayatTo || t.ayatFrom) ? t.ayatFrom : `${t.ayatFrom}–${t.ayatTo}`}`)
    } else if (t.kind === 'drill') {
      if (!drillJilid.has(String(t.jilid))) drillJilid.set(String(t.jilid), [])
      for (let p = Number(t.page); p <= Number(t.pageTo || t.page); p += 1) drillJilid.get(String(t.jilid)).push(p)
    } else if (t.kind === 'jilid') {
      if (!jilid.has(String(t.jilid))) jilid.set(String(t.jilid), [])
      jilid.get(String(t.jilid)).push(t.page)
    } else if (t.kind === 'quran') {
      const e = quran.get(t.surah) || { name: t.surahName, from: t.ayatFrom, to: t.ayatTo || t.ayatFrom }
      e.from = Math.min(e.from, t.ayatFrom)
      e.to = Math.max(e.to, t.ayatTo || t.ayatFrom)
      quran.set(t.surah, e)
    } else if (t.kind === 'hafalan') {
      hafalan.set(t.surah, t.surahName)
    }
  }
  for (const [j, pages] of [...drillJilid].sort((a, b) => Number(a[0]) - Number(b[0]))) parts.push(`Drill Tartil Jilid ${j} hal ${pageRanges(pages)}`)
  if (drillQuran.size) parts.push(`Drill Al-Qur'an Surat ${[...drillQuran.values()].join(', ')}`)
  for (const [j, pages] of [...jilid].sort((a, b) => Number(a[0]) - Number(b[0]))) parts.push(`Baca Tartil Jilid ${j} hal ${pageRanges(pages)}`)
  const surahs = [...quran].sort((a, b) => a[0] - b[0]).map(([, e]) => `${e.name} ayat ${e.from === e.to ? e.from : `${e.from}–${e.to}`}`)
  if (surahs.length) parts.push(`Tadarus Al-Qur'an Surat ${surahs.join(', ')}`)
  const memorised = [...hafalan].sort((a, b) => b[0] - a[0]).map(([, name]) => name)
  if (memorised.length) parts.push(`Hafalan Surat ${memorised.join(', ')}`)
  if (materis.size) parts.push([...materis].join('; '))
  return parts.join('; ')
}

// current journal text + the line from the tests; `previous` is the line this button added before
export function applyJournalLine(current, previous, line) {
  const text = String(current || '')
  if (!line) return text
  if (previous && text.includes(previous)) return text.replace(previous, line)
  if (text.includes(line)) return text
  const own = text.trim()
  return own ? `${own}; ${line}` : line
}
