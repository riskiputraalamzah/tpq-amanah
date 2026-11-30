// The kegiatan on the wali home (rules agreed 2026-11-30): the orange number counts only what needs the parent:
// a retake question or signature, a fee not yet paid, or a result just announced and not opened yet. The server
// says which (`need`, `resultAt`: activity_service badgesFor, which also drops what is long finished); "opened" is
// remembered on this phone, like the announcements closed here.

const keyOf = (santriId) => `tpq.wali.hasil.${santriId}`
const store = () => {
  try {
    return globalThis.localStorage || null
  } catch {
    return null
  }
}

export function readSeen(santriId, storage = store()) {
  try {
    return JSON.parse(storage?.getItem(keyOf(santriId)) || '{}') || {}
  } catch {
    return {}
  }
}

// the Kegiatan page was opened: its results are not news any more
export function markResultsSeen(santriId, activities = [], storage = store()) {
  const seen = readSeen(santriId, storage)
  let changed = false
  for (const a of activities) {
    if (a.resultsAt && seen[a.id] !== a.resultsAt) {
      seen[a.id] = a.resultsAt
      changed = true
    }
  }
  if (!changed) return
  try {
    storage?.setItem(keyOf(santriId), JSON.stringify(seen))
  } catch {
    /* private mode: the mark stays until the next visit */
  }
}

export const attentionOf = (item, seen = {}) => item.need || (item.resultAt && seen[item.id] !== item.resultAt ? 'hasil' : '')

function labelOf(item, attention) {
  if (attention === 'susulan') return { text: 'Konfirmasi susulan', tone: 'warn' }
  if (attention === 'ttd') return { text: 'Tinggal tanda tangan', tone: 'warn' }
  if (attention === 'bayar') return { text: item.payment, tone: item.paymentState === 'sebagian' ? 'warn' : 'danger' }
  if (attention === 'hasil') return { text: 'Hasil sudah keluar', tone: 'info' }
  if (item.finished) return { text: 'Selesai', tone: 'idle' }
  return { text: item.payment, tone: 'ok' }
}

// the number on the tile and the rows under it (what needs attention first)
export function homeActivities(santriId, activities = [], seen = readSeen(santriId)) {
  const rows = activities.map((a, order) => {
    const attention = attentionOf(a, seen)
    const asked = attention === 'susulan' || attention === 'ttd'
    return {
      id: a.id,
      title: a.title,
      attention,
      ...labelOf(a, attention),
      to: asked ? `/wali/santri/${santriId}/susulan/${a.id}` : `/wali/santri/${santriId}/kegiatan`,
      order,
    }
  })
  return {
    count: rows.filter((r) => r.attention).length,
    lines: rows.sort((a, b) => Number(!a.attention) - Number(!b.attention) || a.order - b.order).slice(0, 3),
  }
}
