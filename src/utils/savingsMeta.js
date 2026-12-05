// Shared terminology, visibility rules, and helper metadata for Tabungan / Notulen Keuangan.
// Keeps Guru Dashboard, Admin Dashboard, Detail View, and Public View 100% consistent.

export const TPQ_HELP_WA_PHONE = '6289530397058'

export function isAdminCreatedBook(book) {
  return book?.createdByRole === 'admin'
}

export function getBookVisibility(book) {
  const raw = String(book?.visibility || '').toLowerCase()
  if (raw === 'private' || raw === 'internal' || raw === 'public') {
    return isAdminCreatedBook(book) && raw === 'private' ? 'internal' : raw
  }
  if (book?.isPublished) return 'public'
  return isAdminCreatedBook(book) ? 'internal' : 'private'
}

export function getBookType(book) {
  const raw = String(book?.bookType || '').toLowerCase()
  if (raw === 'santri' || raw === 'general') return raw
  return isAdminCreatedBook(book) ? 'general' : 'santri'
}

export const VISIBILITY_OPTIONS = [
  {
    value: 'private',
    label: 'Pribadi',
    shortDesc: 'Hanya Anda & Admin',
    desc: 'Hanya Anda sebagai pembuat dan Admin yang dapat melihat dan mencatat transaksi. Tidak tampil di guru lain maupun publik.',
    badgeClass: 'vis-private',
  },
  {
    value: 'internal',
    label: 'Internal Guru',
    shortDesc: 'Khusus guru & pengurus TPQ',
    desc: 'Tampil di dashboard semua guru (hanya baca untuk guru lain). Tautan publik luar tetap terkunci.',
    adminDesc: 'Tampil di dashboard semua guru. Semua guru bisa melihat & ikut mencatat transaksi, namun tautan publik luar tetap terkunci.',
    badgeClass: 'vis-internal',
  },
  {
    value: 'public',
    label: 'Publik',
    shortDesc: 'Guru & wali/umum via tautan',
    desc: 'Tampil di dashboard semua guru (hanya baca) dan dapat dipantau siapa saja lewat tautan publik tanpa login.',
    adminDesc: 'Tampil di dashboard semua guru (bisa ikut mencatat) dan dapat dipantau siapa saja lewat tautan publik tanpa login.',
    badgeClass: 'vis-public',
  },
]

export const VISIBILITY_MAP = Object.fromEntries(VISIBILITY_OPTIONS.map((o) => [o.value, o]))

export function getVisibilityMeta(book) {
  const key = getBookVisibility(book)
  return VISIBILITY_MAP[key] || VISIBILITY_MAP.private
}

export function getVisibilityOptionsForBook({ isAdminBook = false } = {}) {
  return isAdminBook
    ? VISIBILITY_OPTIONS.filter((o) => o.value !== 'private')
    : VISIBILITY_OPTIONS
}

export const BOOK_TYPE_OPTIONS = [
  {
    value: 'santri',
    label: 'Tabungan / Iuran Santri',
    shortLabel: 'Santri',
    desc: 'Cocok untuk tabungan kelas, iuran munaqosyah, atau kegiatan santri (dilengkapi pencarian nama santri).',
  },
  {
    value: 'general',
    label: 'Kas / Keuangan Umum',
    shortLabel: 'Kas Umum',
    desc: 'Cocok untuk kas bendahara, kas guru, atau infaq operasional (bebas isi sumber pemasukan tanpa harus memilih santri).',
  },
]

export const BOOK_TYPE_COPY = {
  santri: {
    shortLabel: 'Santri',
    memberWord: 'Santri',
    memberWordPlural: 'Santri',
    incomeFieldLabel: 'Nama Santri *',
    incomePlaceholder: 'Ketik nama santri atau input manual...',
    incomeEditLabel: 'Nama Santri',
    incomeNotesPlaceholder: 'cth: Setoran minggu ini / lunas',
    expensePlaceholder: 'cth: Beli perlengkapan, konsumsi kegiatan',
    summaryTabLabel: 'Rekap Santri',
    summaryTabShort: 'Santri',
    summarySearchPlaceholder: 'Cari nama santri...',
    summaryEmptyText: 'Belum ada data santri yang tercatat',
    summaryTotalLabel: 'Total Setoran',
    summaryLastLabel: 'Terakhir Setor',
    tableMemberHeader: 'Santri / Keterangan',
    publicMemberHeader: 'Total Santri',
    publicSearchPlaceholder: 'Cari nama santri, keterangan, atau catatan...',
  },
  general: {
    shortLabel: 'Kas Umum',
    memberWord: 'Sumber',
    memberWordPlural: 'Sumber',
    incomeFieldLabel: 'Sumber Pemasukan / Nama *',
    incomePlaceholder: 'cth: Infaq Jumat, Kas Ustadzah Aini, Donatur...',
    incomeEditLabel: 'Sumber Pemasukan / Nama',
    incomeNotesPlaceholder: 'cth: Tunai / transfer ke bendahara',
    expensePlaceholder: 'cth: Bisyarah guru, kebersihan, perlengkapan TPQ',
    summaryTabLabel: 'Rekap Sumber',
    summaryTabShort: 'Sumber',
    summarySearchPlaceholder: 'Cari nama / sumber pemasukan...',
    summaryEmptyText: 'Belum ada data sumber pemasukan',
    summaryTotalLabel: 'Total Masuk',
    summaryLastLabel: 'Terakhir Masuk',
    tableMemberHeader: 'Sumber / Keterangan',
    publicMemberHeader: 'Sumber Pemasukan',
    publicSearchPlaceholder: 'Cari sumber, nama, keterangan, atau catatan...',
  },
}

export function getBookTypeCopy(book) {
  return BOOK_TYPE_COPY[getBookType(book)] || BOOK_TYPE_COPY.santri
}

export function buildPublicHelpWaUrl(bookTitle = '') {
  const msg = bookTitle
    ? `Assalamu'alaikum Pengurus TPQ Amanah, saya ingin bertanya mengenai catatan keuangan "${bookTitle}".`
    : `Assalamu'alaikum Pengurus TPQ Amanah, saya ingin bertanya mengenai tabungan / catatan keuangan.`
  return `https://wa.me/${TPQ_HELP_WA_PHONE}?text=${encodeURIComponent(msg)}`
}
