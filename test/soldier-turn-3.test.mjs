// Turn 3: what hangs on the wall of the tent in chapter 9
// (src/soldier/story/nine-scene.js), and the few words that belong to it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DESK,HQ,WALL} from '../src/soldier/story/headquarters.js'
import {hung} from '../src/soldier/story/nine-scene.js'
import {out} from '../src/soldier/posts.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {spoken} from '../src/soldier/story/director.js'

const lines = (n, facts = {}) => chapterOf(n).beats.flatMap(b => spoken([...b.lines ?? [],...b.kind === 'wipe' ? b.last ?? [] : [],...(b.at ?? []).map(a => a[1]),...(b.spots ?? []).flatMap(s => s.lines ?? [])],facts)).map(l => l[0]+': '+l[1])
test('as many as are said, on the side of the tent towards the desk, clear of the ground', () => {
  // Each cap by where its middle is; the cords and the three bulbs are boxes.
  const tops = [], cords = hung(WALL,(x,y) => tops.push([x,y])), parts = [...tops.map(([x,y]) => [x,y-.03,-.075,.33,.33]),...cords.filter(p => p[1] < 2)]
  assert.equal(tops.length,40)
  assert.equal(cords.length,WALL.rows+6)
  // The tent itself, wherever its post is turned.
  const [x,z,w,d,h] = HQ.tents[0], tent = out(HQ,x,z)
  assert.ok(Math.abs(tent.x-WALL.x) < .01)
  for (const [u,y,v,pw,ph] of parts) {
    assert.ok(Math.abs(u)+pw/2 < w/2 && y-ph/2 > .2 && y+ph/2 < h*.62+.02,u+' '+y)
    assert.ok(WALL.z+v < tent.z-d/2,'before the wall')
  }
  assert.ok(DESK[1] < WALL.z-1.5 && DESK[1] > WALL.z-4 && Math.abs(DESK[0]-WALL.x) < 4)
  // No two in one place.
  for (const [k,a] of tops.entries()) for (const b of tops.slice(k+1)) assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1]) > .33)
})
test('said once in each, whoever came home, and only where he who says it lives', () => {
  for (const nhan of ['home','lost',null]) for (const [n,part] of [[9,/Điện chỉ đủ một nơi: bến/],[10,/Vợ con bốn mươi người đó, chỉ Hoàn Cầu nuôi/]]) assert.equal(lines(n,{nhan,khoi:'free'}).filter(l => part.test(l)).length,1)
  // In a talk, he being beaten and nobody shooting, and before anything is decided about him.
  const {beats} = chapterOf(10), why = beats.findIndex(b => b.lines?.some(l => /Vợ con bốn mươi người đó, chỉ Hoàn Cầu nuôi/.test(l[1])))
  assert.ok(beats[why].kind === 'talk' && why > beats.findLastIndex(b => b.kind === 'boss') && why < beats.findIndex(b => b.id === 'colonel'))
  assert.equal(lines(9).filter(l => /Bốn mươi cái mũ/.test(l)).length,1)
  assert.ok(chapterOf(5).beats.filter(b => b.lines?.some(l => /bốn mươi cái tên/.test(l[1]))).every(b => b.when.bombs === 'clear'))
})
