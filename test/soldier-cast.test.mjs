import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {CAST} from '../src/soldier/cast.js'
import {readCast,readSoldier} from '../src/soldier/asset.js'
import {createLooks,readLook,WEARS} from '../src/squad/looks.js'

const file = name => { const b = readFileSync(new URL('../data/street/'+name,import.meta.url)); return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) }

test('every character there is to choose can be had, and hangs on the soldier’s own bones', () => {
  assert.equal(CAST.length,WEARS.who.length)
  const bones = readSoldier(file('soldier.bin')).bones.length
  for (const id of CAST.slice(1)) {
    for (const end of ['.webp','-n.webp']) assert.ok(existsSync(new URL('../data/street/cast-'+id+end,import.meta.url)),id+end)
    const g = readCast(file('cast-'+id+'.bin')), {position,skinIndex,skinWeight,kind} = g.attributes, n = position.count
    assert.ok(g.index.count%3 === 0 && Math.max(...g.index.array) < n,id)
    assert.ok(Math.max(...skinIndex.array) < bones,id)
    for (let i = 0; i < n; i++) assert.ok(Math.abs([0,1,2,3].reduce((s,k) => s+skinWeight.getComponent(i,k),0)-1) < .02,id+' weights')
    // As tall as he is, with both feet on the ground: the shots are aimed at one body.
    const y = [...position.array].filter((_,i) => i%3 === 1)
    assert.ok(Math.max(...y) > 1.76 && Math.max(...y) < 1.95 && Math.abs(Math.min(...y)) < .03,id+' '+Math.min(...y)+' '+Math.max(...y))
    assert.deepEqual([...new Set(kind.array)].sort(),[0,4],id)
  }
})

test('who one is, is told to the others and kept; without a choice each seat has another', () => {
  const sent = [], kept = new Map(), shelf = {read:k => kept.get(k),write:(k,v) => kept.set(k,v)}
  const looks = createLooks({send:(to,data) => sent.push(data),keep:shelf,stay:{read:() => null,write() {}}})
  assert.equal(looks.look().who,0)
  looks.enter('ABCD',2,[1,2])
  looks.choose({who:3})
  assert.equal(looks.look().who,3)
  assert.equal(sent.at(-1).look.p,3)
  assert.equal(looks.look(1).who,0)
  looks.heard(1,{p:4})
  assert.equal(looks.look(1).who,4)
  assert.equal(readLook({p:CAST.length}).who,null)
  assert.equal(createLooks({keep:shelf,stay:{read:() => null,write() {}}}).look().who,3)
})
