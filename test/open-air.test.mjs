import test from 'node:test'
import assert from 'node:assert/strict'
import {SLICES,TALL,STRAY,SIZE,heightOf,openAir,airCode} from '../src/render/openair.js'

test('the slices of air climb from the street to the roofs',() => {
  for (let i = 1; i < SLICES; i++) assert.ok(heightOf(i)-heightOf(i-1) > (i > 1 ? heightOf(i-1)-heightOf(i-2) : 0))
  assert.ok(heightOf(0) < 1 && Math.abs(heightOf(SLICES-1)-TALL-.5) < 1e-6)
  assert.ok(STRAY < SIZE*.4-100,'made again well before its edge is near')
  assert.match(airCode,/void airAt/)
})

test('it is made whole for the load, then a slice a frame, and shown when done',async () => {
  const {Vector3} = await import('three')
  const drawn = [], u = {sun:{value:new Vector3(0,1,0)}}
  let target = null, plans = 0
  const renderer = {getRenderTarget:() => target,setRenderTarget:(t,k) => { target = t; if (t) drawn.push(k) },render() {}}
  const air = openAir({renderer,u},() => plans++)
  assert.equal(u.airBox.value.w,0,'plain light until it is there')
  air.begin(100,-50)
  assert.equal(drawn.length,2*SLICES); assert.equal(plans,1); assert.equal(u.airBox.value.w,1); assert.equal(target,null)
  const first = u.openAir.value
  air.step({x:110,z:-50}); assert.equal(air.busy,false,'near its middle it stays')
  air.step({x:100+STRAY+20,z:-50}); assert.equal(air.busy,true)
  for (let i = 0; i < 2*SLICES; i++) { assert.equal(u.openAir.value,first,'the old one is read until the new is whole'); air.step({x:240,z:-50}) }
  assert.notEqual(u.openAir.value,first); assert.equal(plans,2)
})
