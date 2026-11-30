// The small decisions of utils/draftGuard.js, kept free of the DOM so they can be tested.

// input types where something is written (everything else is a choice: tick, pick, file, date, ...)
const TEXT_TYPES = new Set(['', 'text', 'number', 'tel', 'email', 'url', 'password'])

export function isTextField(el) {
  if (!el || el.readOnly || el.disabled) return false
  if (el.isContentEditable) return true
  if (el.tagName === 'TEXTAREA') return true
  return el.tagName === 'INPUT' && TEXT_TYPES.has(String(el.getAttribute?.('type') || '').toLowerCase())
}

// a search or filter box: what is typed there is not work to protect
export function isSearchField(el) {
  if (!el || el.tagName !== 'INPUT') return false
  if (String(el.getAttribute('type') || '').toLowerCase() === 'search') return true
  const hint = `${el.getAttribute('placeholder') || ''}|${el.getAttribute('aria-label') || ''}`
  return /(^|\|)\s*(cari|ketik nama|filter)\b/i.test(hint)
}

export const valueOf = (el) => (el.isContentEditable ? el.textContent || '' : String(el.value ?? ''))

// Does this button only put the pop-up away (×, Batal, Tutup)? A button that does something ("Tutup buku",
// "Batalkan libur", "× hapus baris") is not one.
export function isCloseButton({ text = '', label = '', className = '', type = '' } = {}) {
  if (type === 'submit') return false
  const t = String(text).trim()
  if (['Batal', 'Tutup', 'Nanti saja'].includes(t)) return true
  if (t && !/^[×✕✖]$/.test(t)) return false // a worded button that is not one of the above does something
  if (label) return /^(tutup|close)\b/i.test(label)
  return /(^|[\s-])close($|[\s-])/i.test(className) || /^[×✕✖]$/.test(t)
}

// Is a written field still unsaved? `typed` is when it was last typed in, `action` when a button of the pop-up was
// last pressed, `saved` when a write last succeeded (one counter for all, so later means larger).
//   inside a pop-up: saved only by "typed, then a button pressed, then a write succeeded"
//   on a page (autosave has no button): saved by any write after the typing
export function isUnsaved({ typed = 0, action = 0, saved = 0, inPopup = true }) {
  if (!typed) return false
  if (!inPopup) return saved < typed
  return !(typed < action && action < saved)
}
