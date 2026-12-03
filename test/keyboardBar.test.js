import test from 'node:test'
import assert from 'node:assert/strict'
import { opensKeyboard, createKeyboardWatch } from '../src/utils/keyboardBar.js'

const input = (type, extra = {}) => ({ tagName: 'INPUT', type, ...extra })

test('pickers never hide the bottom bar; fields that are typed in do', () => {
  for (const t of ['month', 'date', 'time', 'week', 'datetime-local', 'color', 'checkbox', 'file']) assert.equal(opensKeyboard(input(t)), false, t)
  assert.equal(opensKeyboard({ tagName: 'SELECT', type: 'select-one' }), false)
  for (const t of ['text', 'search', 'tel', 'number', 'password', 'email']) assert.equal(opensKeyboard(input(t)), true, t)
  assert.equal(opensKeyboard({ tagName: 'TEXTAREA' }), true)
  assert.equal(opensKeyboard(input('text', { readOnly: true })), false)
  assert.equal(opensKeyboard(null), false)
})

test('the keyboard closed with Back (focus stays) is noticed; the address bar and turning the phone are not a keyboard', () => {
  const w = createKeyboardWatch()
  assert.equal(w.update({ width: 390, height: 760 }), null)
  assert.equal(w.update({ width: 390, height: 704 }), null, 'address bar')
  assert.equal(w.update({ width: 390, height: 430 }), 'open')
  assert.equal(w.update({ width: 390, height: 425 }), null)
  assert.equal(w.update({ width: 390, height: 704 }), 'closed')
  assert.equal(w.update({ width: 760, height: 390 }), null, 'turned')
  assert.equal(w.update({ width: 760, height: 180 }), 'open')
})
