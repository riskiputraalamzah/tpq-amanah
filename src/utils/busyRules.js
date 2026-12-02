// A pop-up is busy while a write that was started inside it is on its way (utils/draftGuard.js). Kept free of the DOM
// so it can be tested.

export const PRESS_WINDOW_MS = 15000 // a write this soon after a press in a pop-up belongs to it (a photo is made smaller first)
export const CLOSE_AFTER_MS = 10000 // a slow connection: after this × / Batal work again, so nobody is ever stuck
export const MAX_BUSY_MS = 60000 // an answer that never comes

export function createBusyTracker({ now = () => Date.now(), touches = (a, b) => a === b, alive = () => true } = {}) {
  let seq = 0
  const running = new Map() // token -> { root, at }

  function prune() {
    for (const [token, job] of running) if (!alive(job.root) || now() - job.at > MAX_BUSY_MS) running.delete(token)
  }

  return {
    start(root) {
      if (!root) return 0
      running.set(++seq, { root, at: now() })
      return seq
    },
    end: (token) => running.delete(token),
    // how long the newest write of this pop-up has been running (null: not busy)
    busyFor(root) {
      prune()
      const mine = [...running.values()].filter((job) => touches(job.root, root))
      return mine.length ? now() - Math.max(...mine.map((job) => job.at)) : null
    },
    roots() {
      prune()
      return [...running.values()].map((job) => job.root)
    },
  }
}

// Is an attempt to put a busy pop-up away stopped? how: 'outside' (a click outside, Esc, back) or 'button' (×, Batal)
export function holdsOpen(busyFor, how) {
  if (busyFor === null) return false
  return how === 'button' ? busyFor < CLOSE_AFTER_MS : true
}
