// One dialog in the app's own design (replaces the browser's confirm() / prompt()). The host is DialogHost.vue, mounted once in App.vue.
//
//   const { ask } = useDialog()
//   if (await ask({ title: 'Lepas tautan?', message: '...', tone: 'danger', confirmText: 'Lepas' })) { ... }   // true / false
//   const reason = await ask({ title: 'Tolak?', input: { label: 'Alasan', required: true } })                  // text / null
//   input.multiline: a text box of a few lines (a reason, a note) instead of one line
//   altText: a third choice between confirm and cancel; the answer is then 'alt'
//   groups: [{ label, items: [text], tone? }] numbered lists (names) that scroll; note: a small line under them
import { reactive } from 'vue'

export const dialogState = reactive({
  open: false,
  title: '',
  message: '',
  tone: 'default', // default | danger
  confirmText: 'Ya, lanjutkan',
  cancelText: 'Batal',
  altText: '',
  groups: [],
  note: '',
  input: null, // { label, placeholder, value, required, maxlength, multiline } when a text is asked for
  resolve: null,
})

export function useDialog() {
  const ask = (options = {}) =>
    new Promise((resolve) => {
      // a dialog still open is cancelled rather than left hanging
      if (dialogState.resolve) dialogState.resolve(dialogState.input ? null : false)
      dialogState.title = options.title || 'Konfirmasi'
      dialogState.message = options.message || ''
      dialogState.tone = options.tone === 'danger' ? 'danger' : 'default'
      dialogState.confirmText = options.confirmText || (options.input ? 'Simpan' : 'Ya, lanjutkan')
      dialogState.cancelText = options.cancelText || 'Batal'
      dialogState.altText = options.input ? '' : options.altText || ''
      dialogState.groups = (options.groups || []).filter((g) => g?.items?.length)
      dialogState.note = options.note || ''
      dialogState.input = options.input
        ? { label: '', placeholder: '', value: '', required: false, maxlength: 200, multiline: false, ...options.input }
        : null
      dialogState.resolve = resolve
      dialogState.open = true
    })

  // answer: true / false for a confirmation ('alt' for the third choice), the (trimmed) text or null for an input
  const close = (confirmed) => {
    const resolve = dialogState.resolve
    const result = dialogState.input
      ? confirmed ? String(dialogState.input.value || '').trim() : null
      : confirmed === 'alt' ? 'alt' : !!confirmed
    dialogState.open = false
    dialogState.resolve = null
    dialogState.input = null
    if (resolve) resolve(result)
  }

  return { ask, close, dialogState }
}
