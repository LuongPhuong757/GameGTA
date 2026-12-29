import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ducks,spread} from '../src/soldier/foes.js'
import {hardyOf} from '../src/soldier/growth.js'
import {GUNS} from '../src/ordnance/guns.js'
import {lookSettings} from '../src/game/input/sense.js'
import {speeds,slide} from '../src/game/input/speeds.js'
import {markup} from '../src/game/input/guide.js'

test('a man keeps down till it is his turn, is up a moment after his burst, then down again', () => {
  assert.equal(ducks({turn:false}),true)
  assert.equal(ducks({turn:true,next:0}),false)
  // Behind something he comes up only just before he shoots.
  assert.equal(ducks({turn:true,next:1,cover:true}),true)
  assert.equal(ducks({turn:true,next:.3,cover:true}),false)
  assert.equal(ducks({turn:true,next:1}),false)
  assert.equal(ducks({turn:true,duck:2,stay:.5}),false)
  assert.equal(ducks({turn:true,duck:2,stay:0}),true)
  assert.equal(ducks({turn:true,change:1}),true)
})

test('the men stand a fifth more with every chapter, and shoot straight near by but less so far off', () => {
  for (let n = 1; n <= 10; n++) assert.ok(Math.abs(hardyOf(n)-(2+.4*(n-1))) < 1e-9)
  assert.equal(hardyOf(14),hardyOf(10))
  // How wide a round goes at him, in metres, grows with every step back.
  const wide = d => spread({skill:1},d)*d
  for (const d of [10,30,50,70,100]) assert.ok(wide(d+30) > wide(d)*1.2)
  assert.ok(spread({skill:1},30,6) > spread({skill:1},30)*1.5 && spread({skill:1,aware:.6},30) > spread({skill:1},30)*1.5)
  // The last of them all is as he was.
  assert.ok(spread({lord:true},30) > spread({},30) && spread({high:true,lord:true},30) > spread({high:true},30))
})

test('the M4 and the AK fire no faster than eight rounds a second, and bring a man down as soon with three', () => {
  assert.ok(GUNS.rifle.rate >= .125 && GUNS.ak.rate > GUNS.rifle.rate*1.2)
  assert.ok(3*36*.92*GUNS.rifle.power >= 100 && 2*36*.92*GUNS.ak.power >= 100)
})

test('the look through the sights has a speed of its own, kept as the other is', () => {
  const kept = new Map(), store = () => ({getItem:k => kept.get(k) ?? null,setItem:(k,v) => kept.set(k,v),removeItem:k => kept.delete(k)})
  const sense = lookSettings(store)
  assert.equal(sense.aim,1)
  const said = {}, input = {dataset:{act:'aim'},value:'.6',setAttribute(k,v) { said[k] = v },parentElement:{querySelector:() => said}}
  assert.equal(slide(input,sense),true)
  assert.equal(said.textContent,'0.6×')
  assert.ok(Math.abs(lookSettings(store).aim-.6) < 1e-9)
  assert.equal(sense.speed,1)
  // It is no part of the plain look: only the sights use it.
  assert.deepEqual(sense.apply({dx:1,dy:1}),{dx:1,dy:1})
  assert.equal(slide({dataset:{act:'invert'}},sense),false)
  sense.setAim(1)
  assert.equal(kept.size,0)
  assert.match(readFileSync(new URL('../src/soldier/sight.js',import.meta.url),'utf8'),/arms\.sense\?\.aim \?\? 1/)
})

test('both are on the pause card, in his language, and named apart from those on the Controls page', () => {
  const html = speeds({speed:1.5,aim:.5},'card')
  assert.match(html,/for="card-speed">Độ nhạy chuột</)
  assert.match(html,/id="card-aim"[^>]*value="0.5"/)
  assert.match(readFileSync(new URL('../src/main.js',import.meta.url),'utf8'),/ui\.menu\.sliders\(withSpeech\(speedRows\(sense\),soldier\.speech\)\)/)
  // The other game's page keeps its own.
  assert.match(markup('keyboard',false,{speed:1,invert:false}),/Look speed/)
})
