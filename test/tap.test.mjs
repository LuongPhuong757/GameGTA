import test from 'node:test'
import assert from 'node:assert/strict'
import {TAP,tapKey} from '../src/game/input/tap.js'

test('a short press is a tap, a held one is not', () => {
  const key = tapKey()
  key.down(1000); assert.equal(key.up(1000+TAP/2),true)
  key.down(2000); assert.equal(key.up(2000+TAP+1),false)
})
test('one press gives one tap, and none after a reset', () => {
  const key = tapKey()
  assert.equal(key.up(10),false)
  key.down(100); key.up(150)
  assert.equal(key.up(160),false)
  key.down(200); key.reset()
  assert.equal(key.up(220),false)
})
