// Izin Santri: which tab and which calendar days an izin belongs to.

// The days an izin still holds. Partly cancelled: the days before the cancel stay (the child really was away).
export function validDates(item) {
  const dates = Array.isArray(item?.dates) ? item.dates : []
  if (item?.status === 'active') return dates
  // without cancelledDates (an older server) there is no telling which days stayed
  if (item?.status !== 'partly_cancelled' || !Array.isArray(item.cancelledDates)) return []
  return dates.filter((d) => !item.cancelledDates.includes(d))
}

export const isToday = (item, today) => validDates(item).includes(today)
// the days after today, in order; an izin that started today (or earlier) and goes on counts too
export const nextDates = (item, today) => validDates(item).filter((d) => d > today).sort()
export const isUpcoming = (item, today) => nextDates(item, today).length > 0

export const LIST_FILTERS = [
  { value: 'today', label: 'Hari ini' },
  { value: 'upcoming', label: 'Mendatang' },
  { value: 'all', label: 'Semua' },
  { value: 'cancelled', label: 'Dibatalkan' },
]

export function matchTab(item, tab, today) {
  if (tab === 'today') return isToday(item, today)
  if (tab === 'upcoming') return isUpcoming(item, today)
  if (tab === 'cancelled') return item.status !== 'active'
  return true
}

// "Lihat di kalender": today when the izin covers it, else its next day, else its first
export function focusDate(item, today) {
  const dates = [...validDates(item)].sort()
  return dates.find((d) => d >= today) || dates[0] || ''
}

const nextDate = (item, today) => nextDates(item, today)[0] || ''
const createdMs = (item) => new Date(item.createdAt || 0).getTime() || 0

// upcoming: the nearest first; the other tabs: the newest record first
export function sortForTab(items, tab, today) {
  return [...items].sort((a, b) =>
    (tab === 'upcoming' ? nextDate(a, today).localeCompare(nextDate(b, today)) : 0) || createdMs(b) - createdMs(a),
  )
}
