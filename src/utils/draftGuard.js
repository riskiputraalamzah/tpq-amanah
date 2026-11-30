// Nothing typed may be lost by accident (2026-11-30: a long note vanished because a click landed outside the
// pop-up). One guard for the whole app, so every pop-up (also the ones made later) is covered without code of its own.
//
// While a pop-up holds unsaved typing or choices:
//   - a click outside it, and Esc, do not close it (it shakes and says how to close it);
//   - its × / Batal button asks first;
//   - going back / to another page, and reloading or closing the tab, ask first.
// Esc in a reply box on a page keeps the reply.
// A drag that starts inside a pop-up and ends outside (selecting text) never closes it, typed or not.
// On an ordinary page, long text (a textarea) asks before the page is left.
//
// Attributes, for the rare case the guard cannot tell by itself:
//   data-unsaved="1"        this has unsaved work (state held in code only)
//   data-draft="off"        ignore this field / button / pop-up
//   data-draft-edit         pressing this button changes what will be saved
//   data-draft-page="off"   this page asks before leaving by itself

import { useDialog } from '@/composables/useDialog'
import { useToast } from '@/composables/useToast'
import { isCloseButton, isSearchField, isTextField, isUnsaved, valueOf } from './draftRules'

const DIALOGISH = '[role="dialog"],[role="alertdialog"],[aria-modal="true"]'
const CHOICE_BUTTON = '[aria-pressed],[aria-checked],[role="radio"],[role="option"],[role="switch"],[role="checkbox"],[data-draft-edit]'
const PAGE_MIN_CHARS = 10

let seq = 0 // one counter for "typed", "pressed" and "saved"
let savedAt = 0
const fields = new Map() // field -> { base, typed }
const chosen = new Map() // pop-up -> when a choice was last made in it
const pressed = new Map() // pop-up -> when one of its buttons was last pressed

const isElement = (el) => typeof Element !== 'undefined' && el instanceof Element
const visible = (el) => el.isConnected && el.getClientRects().length > 0
const ignored = (el) => !!el.closest('[data-draft="off"]')

// the full-screen layer (or the dialog box itself) of a pop-up
function isPopup(el) {
  if (getComputedStyle(el).position !== 'fixed') return false
  if (el.matches(DIALOGISH)) return true
  const box = el.getBoundingClientRect()
  if (box.width < window.innerWidth * 0.9 || box.height < window.innerHeight * 0.9) return false
  const name = typeof el.className === 'string' ? el.className : ''
  return /overlay|modal|backdrop|lightbox|scrim/i.test(name) || el.classList.contains('inset-0') || !!el.querySelector(DIALOGISH)
}

function popupOf(el) {
  for (let node = el; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
    if (isPopup(node)) return node
  }
  return null
}

function prune() {
  for (const map of [fields, chosen, pressed]) {
    for (const el of map.keys()) if (!el.isConnected) map.delete(el)
  }
}

const lastPress = (el) => Math.max(0, ...[...pressed].filter(([root]) => root.contains(el)).map(([, at]) => at))

function fieldUnsaved(el, state, popup) {
  if (valueOf(el) === state.base) return false
  return isUnsaved({ typed: state.typed, action: popup ? lastPress(el) : 0, saved: savedAt, inPopup: !!popup })
}

// unsaved work inside this pop-up
function dirtyIn(root) {
  prune()
  if (!root.isConnected || ignored(root)) return false
  if (root.matches('[data-unsaved="1"]') || root.querySelector('[data-unsaved="1"]')) return true
  for (const [el, state] of fields) if (root.contains(el) && fieldUnsaved(el, state, root)) return true
  for (const [popup, at] of chosen) if (root.contains(popup) && at > savedAt) return true
  return false
}

function openPopups() {
  prune()
  const list = new Set()
  for (const el of [...fields.keys(), ...chosen.keys(), ...document.querySelectorAll('[data-unsaved="1"]')]) {
    const popup = popupOf(el)
    if (popup && visible(popup)) list.add(popup)
  }
  return [...list]
}

const dirtyPopup = () => openPopups().find(dirtyIn) || null

function pageDirty() {
  for (const [el, state] of fields) {
    if (!(el.tagName === 'TEXTAREA' || el.isContentEditable)) continue
    if (!visible(el) || popupOf(el) || el.closest('[data-draft-page="off"]')) continue
    if (valueOf(el).trim().length >= PAGE_MIN_CHARS && fieldUnsaved(el, state, null)) return true
  }
  return !!document.querySelector('[data-unsaved="1"]')
}

function forget(root = null) {
  for (const map of [fields, chosen, pressed]) {
    for (const el of map.keys()) if (!root || root.contains(el)) map.delete(el)
  }
}

export function installDraftGuard({ router, api }) {
  const { ask } = useDialog()
  const toast = useToast()
  let downOn = null
  let bypass = null
  let toldAt = 0

  const discard = (title) =>
    ask({ title, message: 'Isian yang belum disimpan akan hilang.', confirmText: 'Buang', cancelText: 'Lanjut mengisi', tone: 'danger' })

  function stop(event) {
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  function nudge(root) {
    const box = root.firstElementChild || root
    if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      box.animate?.([{ translate: '0' }, { translate: '-10px' }, { translate: '9px' }, { translate: '-6px' }, { translate: '0' }], { duration: 320 })
    }
    if (Date.now() - toldAt > 3500) {
      toldAt = Date.now()
      toast.info('Isian belum disimpan, jadi tidak ditutup. Untuk membatalkan, tekan × atau Batal.')
    }
  }

  function remember(el) {
    if (!isElement(el) || fields.has(el) || !isTextField(el) || isSearchField(el) || ignored(el)) return
    fields.set(el, { base: valueOf(el), typed: 0 })
  }

  const on = (type, handler) => window.addEventListener(type, handler, true) // before any handler of the page

  on('pointerdown', (e) => (downOn = e.target))
  on('focusin', (e) => remember(e.target))
  on('beforeinput', (e) => remember(e.target))

  const edited = (e) => {
    const el = e.target
    if (!isElement(el) || ignored(el) || isSearchField(el)) return
    if (isTextField(el)) {
      if (!fields.has(el)) fields.set(el, { base: '', typed: 0 })
      fields.get(el).typed = ++seq
    } else if (el.matches('input,select')) {
      const popup = popupOf(el)
      if (popup) chosen.set(popup, ++seq)
    }
  }
  on('input', edited)
  on('change', edited)

  on('submit', (e) => {
    const popup = popupOf(e.target)
    if (popup) pressed.set(popup, ++seq)
  })

  on('click', (e) => {
    const target = e.target
    if (!isElement(target)) return
    const button = target.closest('button,[role="button"]')
    if (bypass && button === bypass) {
      bypass = null
      return
    }

    // a click on the dark area around a pop-up
    if (isPopup(target)) {
      // pressed inside, released outside (selecting text): the browser calls that a click on the dark area
      if (downOn && downOn !== target && target.contains(downOn)) return stop(e)
      // a dark layer with nothing in it sits beside its box: look at whatever pop-up is open
      const root = dirtyIn(target) ? target : !target.firstElementChild ? dirtyPopup() : null
      if (root) {
        stop(e)
        nudge(root)
      }
      return
    }

    if (!button) return
    const popup = popupOf(button)
    if (!popup) return
    const closes = isCloseButton({
      text: button.textContent,
      label: button.getAttribute('aria-label') || '',
      className: typeof button.className === 'string' ? button.className : '',
      type: button.getAttribute('type') || '',
    })
    if (closes) {
      // the app's own question box closes with its own buttons
      if (button.closest('.dlg-overlay') || !dirtyIn(popup)) return
      stop(e)
      discard('Buang isian ini?').then((yes) => {
        if (!yes) return
        forget(popup)
        bypass = button
        button.click()
      })
    } else if (!ignored(button)) {
      if (button.matches(CHOICE_BUTTON)) chosen.set(popup, ++seq)
      else pressed.set(popup, ++seq)
    }
  })

  on('keydown', (e) => {
    if (e.key !== 'Escape') return
    const own = isElement(e.target) ? popupOf(e.target) : null
    // a reply box on a page: Esc would throw the reply away
    const box = !own && isElement(e.target) && e.target.tagName === 'TEXTAREA' ? fields.get(e.target) : null
    if (box && valueOf(e.target).trim().length >= PAGE_MIN_CHARS && fieldUnsaved(e.target, box, null)) {
      stop(e)
      nudge(e.target.parentElement)
      return
    }
    const root = own ? (dirtyIn(own) ? own : null) : dirtyPopup()
    if (!root) return
    stop(e)
    nudge(root)
  })

  window.addEventListener('beforeunload', (e) => {
    if (!dirtyPopup() && !pageDirty()) return
    e.preventDefault()
    e.returnValue = ''
  })

  // the phone's back button, a menu tap, any change of page
  router.beforeEach(async (to, from) => {
    if (!from.matched.length) return true
    const leaving = to.path !== from.path
    if (!dirtyPopup() && !(leaving && pageDirty())) {
      if (leaving) forget()
      return true
    }
    const yes = await discard('Tinggalkan halaman ini?')
    if (yes) forget()
    return yes
  })

  // a write that succeeded: what was typed before the button that sent it is safe
  api.interceptors.response.use((response) => {
    if (['post', 'put', 'patch', 'delete'].includes(String(response.config?.method).toLowerCase())) savedAt = ++seq
    return response
  })
}
