// The Swiss village in full detail (src/island/real): each part sound and
// light enough, its bodies where it is drawn, its surfaces all there.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {LAYERS,UV,KIND} from '../src/island/real/layers.js'
import {HOUSES} from '../src/island/real/alpine.js'
import {detail,STANDS,LANE,bodies} from '../src/island/real/village.js'
import {Site} from '../src/island/sights/kit.js'

const parts = ['house0','house1','house2','church','lane']
test('each detailed part is sound, light enough, and lighter for a phone',() => {
  for (const what of parts) {
    const g = detail({what}), low = detail({what,low:true}), n = g.attributes.position.count, {index} = g
    assert.ok(index.count/3 < 45000 && low.index.count < index.count,`${what} ${index.count/3} ${low.index.count/3}`)
    assert.ok(index.array.every(i => i < n) && g.attributes.position.array.every(Number.isFinite))
    for (let i = 0; i < n; i++) { const k = g.attributes.color.array[4*i+3]; assert.ok(k >= UV && k < UV+LAYERS.length || k >= KIND && k < KIND+16,`${what} ${k}`) }
    // The same every time, wherever it is made.
    assert.deepEqual(detail({what}).attributes.position.array,g.attributes.position.array)
  }
})
test('a house faces out: the greater part of what it is drawn with looks away from its middle',() => {
  const g = detail({what:'house0'}), p = g.attributes.position.array, q = g.index.array
  let out = 0, sum = 0
  for (let i = 0; i < q.length; i += 3) {
    const [a,b,c] = [q[i],q[i+1],q[i+2]].map(k => p.subarray(3*k,3*k+3)), u = [0,1,2].map(k => b[k]-a[k]), v = [0,1,2].map(k => c[k]-a[k]), n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
    const l = Math.hypot(...n), nor = g.attributes.normal.array, k = 4*q[i]
    if (l < 1e-6) continue
    sum++; if (n[0]*nor[k]+n[1]*nor[k+1]+n[2]*nor[k+2] > 0) out++
  }
  assert.ok(out/sum > .99,`${out} of ${sum} wound as they face`)
})
test('the houses keep out of the lane and of each other, and can be landed on',() => {
  const S = new Site(true)
  bodies(S)
  assert.ok(S.box.list.filter(b => b.roof && b.camera).length > STANDS.length*4)
  STANDS.forEach(([k,x,z],i) => {
    const {w,d} = HOUSES[k]
    assert.ok(Math.abs(x-LANE.x)-d/2 > LANE.half+2)
    STANDS.forEach(([j,X,Z],l) => { if (l > i && (x < LANE.x) === (X < LANE.x)) assert.ok(Math.abs(z-Z) > (w+HOUSES[j].w)/2+2.3) })
  })
})
test('every surface has its pictures, and its maker is credited',() => {
  const credits = readFileSync('data/street/CREDITS.md','utf8')
  for (const l of LAYERS) {
    assert.ok(existsSync(`data/street/place-${l.name}.webp`) && (l.cut || existsSync(`data/street/place-${l.name}-n.webp`)),l.name)
    if (!l.cut) assert.ok(credits.includes(l.id),l.id)
  }
})
