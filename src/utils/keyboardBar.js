// When the bottom bar steps aside: only while the on-screen keyboard really has the room.
// A date / month / time field or a select opens a picker, not the keyboard, and Android leaves the focus on it after the
// choice: they never hide the bar (3 Dec 2026, Monitor KBM: the bar stayed away after choosing a month).
const NO_KEYBOARD = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'date', 'month', 'time', 'week', 'datetime-local', 'image', 'hidden']
const KEYBOARD_PX = 140 // smaller changes are the browser's own address bar

export function opensKeyboard(el) {
  if (!el || el.disabled || el.readOnly) return false
  const tag = String(el.tagName || '').toLowerCase()
  if (tag === 'textarea') return true
  if (tag === 'input') return !NO_KEYBOARD.includes(String(el.type || 'text').toLowerCase()) && el.inputMode !== 'none'
  return false
}

// Follows the visible height: tells when the keyboard opened or closed (the Back button closes it but keeps the focus).
// update({ width, height }) -> 'open' | 'closed' | null (nothing changed)
export function createKeyboardWatch() {
  let width = 0
  let full = 0
  let open = false
  return {
    update(size) {
      if (size.width !== width) {
        // turned around: a new full height
        width = size.width
        full = size.height
        open = false
        return null
      }
      full = Math.max(full, size.height)
      const now = full - size.height > KEYBOARD_PX
      if (now === open) return null
      open = now
      return now ? 'open' : 'closed'
    },
  }
}
