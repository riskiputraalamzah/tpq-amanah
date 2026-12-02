// Cards on the Dashboard that load after the page (Kelengkapan LPJ, Pendaftar baru) hold their place with a skeleton
// while they load, so the page does not jump down when they arrive. Whether a card came last time is remembered on
// this phone per account: a teacher who never has the card gets no skeleton that would then vanish (a jump up).

const KEY = 'tpq.dashboardCards'

function storage() {
  try {
    return globalThis.localStorage || null
  } catch {
    return null
  }
}

function readAll() {
  try {
    return JSON.parse(storage()?.getItem(KEY) || '{}') || {}
  } catch {
    return {}
  }
}

// was this card shown the last time this account opened the Dashboard? fallback: never opened here yet
export function expectCard(card, uid, fallback = false) {
  const seen = readAll()[`${uid || '-'}:${card}`]
  return typeof seen === 'boolean' ? seen : fallback
}

export function rememberCard(card, uid, shown) {
  const store = storage()
  if (!store) return
  try {
    const all = readAll()
    all[`${uid || '-'}:${card}`] = !!shown
    store.setItem(KEY, JSON.stringify(all))
  } catch {
    /* storage full or blocked: only the skeleton hint is lost */
  }
}
