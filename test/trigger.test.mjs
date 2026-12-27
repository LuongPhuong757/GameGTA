// The soldier's trigger: no press of the mouse is lost, however short it was
// and however long the browser took over a picture.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pointers} from '../src/game/input/pointers.js'

function mouse() {
  const listeners = [], view = {}, canvas = {classList:{add() {},toggle() {},remove() {}},requestPointerLock() { return Promise.resolve() }}
  const page = {querySelector:() => null,pointerLockElement:canvas,exitPointerLock() {}}
  const saved = {document:globalThis.document,window:globalThis.window,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight}
  Object.assign(globalThis,{document:page,window:view,innerWidth:1000,innerHeight:600})
  const pointer = pointers((target,type,fn) => listeners.push({target,type,fn}),canvas,{paused:false},{},{pad:{querySelectorAll:() => []},activity() {}},() => {},() => {},true)
  const fire = (target, type, e) => { for (const l of listeners) if (l.target === target && l.type === type) l.fn({type,target:canvas,preventDefault() {},...e}) }
  return {pointer,down:() => fire(canvas,'mousedown',{button:0}),up:() => fire(view,'mouseup',{button:0}),end:() => Object.assign(globalThis,saved)}
}

test('a click over between two ticks fires once', () => {
  const m = mouse()
  try {
    m.down(); m.up()
    assert.deepEqual([m.pointer.trigger(),m.pointer.trigger()],[true,false])
  } finally { m.end() }
})

test('let go and pressed again between two ticks, it is a new press', () => {
  const m = mouse()
  try {
    m.down()
    assert.equal(m.pointer.trigger(),true)
    m.up(); m.down()
    assert.deepEqual([m.pointer.trigger(),m.pointer.trigger(),m.pointer.trigger()],[false,true,true])
    m.up()
    assert.equal(m.pointer.trigger(),false)
    m.down(); m.pointer.reset()
    assert.equal(m.pointer.trigger(),false)
  } finally { m.end() }
})
