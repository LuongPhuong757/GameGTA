import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {bearing,clear} from '../src/soldier/top.js'
import {side} from '../src/soldier/hunt.js'

test('the arrow keeps out from under what stands at the top', () => {
  for (const [w,h] of [[1280,720],[1440,900],[1920,1080]]) {
    const k = Math.min(2,Math.max(1,h/640)), box = {mid:w/2,half:300,floor:210}
    for (let x = w/2-300; x <= w/2+300; x += 20) for (let y = 50; y < h; y += 10) {
      const at = clear({x,y,out:false},box,k)
      // Its metres reach 92 of its own size over its point.
      assert.ok(at-92*k >= box.floor && at >= y,`${w}: ${x} ${y} -> ${at}`)
      if (y >= box.floor+97*k) assert.equal(at,y)
      assert.ok(clear({x,y,out:true},box,k)-36*k >= box.floor)
    }
    assert.equal(clear({x:60,y:60,out:false},box,k),60,'at the side it is let be')
    // It goes down by degrees, not at a jump.
    let was = clear({x:60,y:60,out:false},box,k)
    for (let x = 61; x < w/2; x++) { const y = clear({x,y:60,out:false},box,k); assert.ok(y-was < 5 && y >= was-1e-9); was = y }
  }
  assert.equal(clear({x:640,y:60,out:false},{mid:640,half:0,floor:0}),60)
})

test('the sign by the news points where its words say', () => {
  const p = {x:10,z:-20}
  for (let k = 0; k < 24; k++) for (let j = 0; j < 9; j++) {
    const a = k/24*6.2832, yaw = j*.7, at = {x:p.x+Math.sin(a)*50,z:p.z-Math.cos(a)*50}, turn = bearing(p,at,yaw), [across,up] = [Math.sin(turn),Math.cos(turn)]
    const words = side(p,at,yaw), most = Math.abs(across) > Math.abs(up)+1e-6
    if (Math.abs(Math.abs(across)-Math.abs(up)) < 1e-3) continue
    assert.equal(words,most ? across > 0 ? 'bên phải' : 'bên trái' : up > 0 ? 'phía trước' : 'sau lưng')
  }
})

test('the news is about half as large as it was, and stands in the row at the top', () => {
  const css = readFileSync(new URL('../src/soldier/status.css',import.meta.url),'utf8'), js = readFileSync(new URL('../src/soldier/status.js',import.meta.url),'utf8')
  const [,least,share,most] = css.match(/\.war \.banner b \{[^}]*font-size:clamp\((\d+)px,([\d.]+)vw,(\d+)px\)/)
  for (const w of [1280,1440,1920]) {
    const now = Math.min(+most,Math.max(+least,w*share/100)), was = Math.min(70,Math.max(38,w*.054))
    assert.ok(now/was > .42 && now/was < .55,w+': '+now/was)
  }
  const top = js.slice(js.indexOf('<div class="top">'),js.indexOf('<div class="post"'))
  assert.deepEqual([...top.matchAll(/<div class="(wave|boss|stake|banner)"/g)].map(m => m[1]),['wave','boss','stake','banner'])
  // None of them says for itself where it stands, or it could lie on another.
  for (const [,rule] of css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'').matchAll(/\.war \.(?:wave|boss|stake|banner) \{([^}]*)\}/g)) assert.doesNotMatch(rule,/position:|top:/)
})
