// Izin Santri: which tab and which calendar days an izin belongs to.

// The days an izin still holds. Partly cancelled: the days before the cancel stay (the child really was away).
export function validDates(item) {
  const dates = Array.isArray(item?.dates) ? item.dates : []
  if (item?.status === 'active') return dates
  // without cancelledDates (an older server) there is no telling which days stayed
  if (item?.status !== 'partly_cancelled' || !Array.isArray(item.cancelledDates)) return []
  return dates.filter((d) => !item.cancelledDates.includes(d))
}

// A day a teacher recorded again in Absen Santri (the child came after all, say): { status, byName } or null
export const teacherDay = (item, d) => item?.teacherDays?.[d] || null
const AWAY = ['izin', 'sakit']
// the child really stayed away that day; a teacher's izin/sakit counts, hadir/alfa does not
export function awayOn(item, d) {
  const t = teacherDay(item, d)
  return !t || AWAY.includes(t.status)
}
// izin or sakit on that day (a teacher may have changed it)
export function typeOn(item, d) {
  const t = teacherDay(item, d)
  return t && AWAY.includes(t.status) ? t.status : item.type
}
// the held days on which the teacher recorded something else: [{ date, status, byName }]
export const cameDays = (item) =>
  validDates(item)
    .filter((d) => !awayOn(item, d))
    .sort()
    .map((d) => ({ date: d, ...teacherDay(item, d) }))
const STATUS_WORD = { hadir: 'Datang', alfa: 'Alfa' }
export const teacherWord = (t) => STATUS_WORD[t?.status] || 'Diubah'

// listed under "Hari ini" (with a mark when the teacher recorded the child present); counted only when away
export const isToday = (item, today) => validDates(item).includes(today)
// the days after today the child stays away, in order; an izin that started today (or earlier) and goes on counts too
export const nextDates = (item, today) => validDates(item).filter((d) => d > today && awayOn(item, d)).sort()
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

// the number on a tab: under "Hari ini" only the ones really away today
export const countsFor = (item, tab, today) => matchTab(item, tab, today) && (tab !== 'today' || awayOn(item, today))

// "Lihat di kalender": today when the izin covers it, else its next day, else its first
export function focusDate(item, today) {
  const dates = [...validDates(item)].sort()
  return dates.find((d) => d >= today) || dates[0] || ''
}

const nextDate = (item, today) => nextDates(item, today)[0] || ''
const createdMs = (item) => new Date(item.createdAt || 0).getTime() || 0

// upcoming: the nearest first; today: the ones who came after all last; then the newest record first
export function sortForTab(items, tab, today) {
  return [...items].sort((a, b) =>
    (tab === 'upcoming' ? nextDate(a, today).localeCompare(nextDate(b, today)) : 0)
    || (tab === 'today' ? Number(!awayOn(a, today)) - Number(!awayOn(b, today)) : 0)
    || createdMs(b) - createdMs(a),
  )
}
