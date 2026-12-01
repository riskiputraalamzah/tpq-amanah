// The full-screen "hold to take the trust" moment of PJ Absen (components/absen/PjHoldFx.vue shows it). The state
// lives here, outside the buttons: the card or sheet that started it may disappear as soon as the server says yes,
// while the celebration goes on.
//
//   holding(p) -> release()                      let go early: the light goes back
//   holding(1) -> waiting() -> win() | fail()    win: flash, then the seal (or a check), closes itself or on a tap
//
// phase: idle | holding | back | waiting | win | sealed | fail
import { reactive, readonly } from 'vue'

export const PJ_HOLD_MS = 1800
export const PJ_TIMES = { back: 320, flash: 420, close: 3200, fail: 1600 }

const state = reactive({ phase: 'idle', progress: 0, headline: '', detail: '', seal: false, slotLabel: '', time: '', early: false })

let timers = []
let raf = 0
let waiters = []

const nextFrame = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(() => fn(Date.now()), 16))
const dropFrame = (id) => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id))
const later = (fn, ms) => timers.push(setTimeout(fn, ms))
function stopAll() {
  timers.forEach(clearTimeout)
  timers = []
  dropFrame(raf)
}

const captionFor = (p) => (p < 0.4 ? 'Bismillah…' : p < 0.78 ? 'Tahan terus…' : 'Sedikit lagi!')

function close() {
  stopAll()
  Object.assign(state, { phase: 'idle', progress: 0, headline: '', detail: '', seal: false, early: false })
  const done = waiters
  waiters = []
  done.forEach((resolve) => resolve())
}

function holding(progress) {
  if (['waiting', 'win', 'sealed', 'fail'].includes(state.phase)) return
  stopAll()
  state.phase = 'holding'
  state.progress = Math.max(0, Math.min(1, progress))
  state.headline = captionFor(state.progress)
  state.detail = ''
  state.early = false
}

function release() {
  if (state.phase !== 'holding') return
  state.phase = 'back'
  state.headline = 'Yaah, kurang sedikit'
  state.early = state.progress > 0.04
  const from = state.progress
  let start = null
  const step = (t) => {
    if (start === null) start = t
    state.progress = Math.max(0, from * (1 - (t - start) / PJ_TIMES.back))
    if (state.progress > 0) raf = nextFrame(step)
    else {
      // the hint stays a moment after the light is gone
      const hint = state.early
      close()
      if (hint) {
        state.early = true
        later(() => (state.early = false), 1300)
      }
    }
  }
  raf = nextFrame(step)
}

function waiting(text) {
  stopAll()
  Object.assign(state, { phase: 'waiting', progress: 1, headline: text, detail: '', early: false })
}

// -> resolves when the overlay is gone
function win({ headline, detail = '', seal = false, slotLabel = '' }) {
  stopAll()
  const now = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(11, 16).replace(':', '.')
  Object.assign(state, { phase: 'win', progress: 1, headline: 'Alhamdulillah!', detail: '', seal, slotLabel, time: now })
  later(() => Object.assign(state, { phase: 'sealed', headline, detail }), PJ_TIMES.flash)
  later(close, PJ_TIMES.flash + PJ_TIMES.close)
  return closed()
}

function fail(message) {
  stopAll()
  Object.assign(state, { phase: 'fail', progress: 1, headline: 'Belum berhasil', detail: message })
  later(close, PJ_TIMES.fail)
}

// a tap (or Escape) ends the celebration or the error at once; never while holding or saving
function dismiss() {
  if (['win', 'sealed', 'fail'].includes(state.phase)) close()
}

const closed = () => (state.phase === 'idle' ? Promise.resolve() : new Promise((resolve) => waiters.push(resolve)))
const active = () => state.phase !== 'idle'

export function usePjFx() {
  return { state: readonly(state), holding, release, waiting, win, fail, dismiss, close, closed, active }
}
