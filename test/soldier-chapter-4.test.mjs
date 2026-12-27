import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {kyoto as gardens} from '../src/island/sights/kyoto.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'
import {createGround} from '../src/soldier/ground.js'
import {solids} from '../src/soldier/posts.js'
import {four} from '../src/soldier/story/four.js'
import {WORKS,HILLS,WATCH,kyoto} from '../src/soldier/story/kyoto.js'

const said = b => [...b.lines ?? [],...(b.at ?? []).map(a => a[1])].map(l => l[1]).join(' ')

test('they come by fours with one shield among them, told of when first met', () => {
  const forces = four.beats.filter(b => b.force)
  assert.ok(forces.every(b => b.force.size === 4 && (b.force.shields ?? 0) <= 1))
  const first = forces.find(b => b.force.shields)
  assert.match(said(first),/khiên/)
  assert.equal(WATCH.flatMap(t => t.men).filter(m => m.plate).length,1)
  assert.ok(WATCH.every(t => t.men.length <= 3))
})

test('those who go to see, or search, can get from their beats to wherever the player passes, and back', () => {
  const shapes = [...gardens({plain:true}).solids,...solids(WORKS)], geo = geometry({shapes},new Vector3()), ground = createGround(geo,body(geo,() => false),HILLS)
  const passes = [[kyoto(226,150),kyoto(226,112)],[kyoto(190,60),kyoto(165,75),kyoto(150,45)],[kyoto(118,44),kyoto(96,40)]]
  for (const [k,t] of WATCH.entries()) for (const m of t.men) for (const [x,z] of passes[k]) {
    const [u,v] = m.beat[0]
    ground.reset()
    for (let n = 0; n < 500; n++) ground.step(new Vector3((u+x)/2,0,(v+z)/2))
    const to = ground.settle(x,z)
    assert.ok(to && ground.route(u,v,to[0]+.5,to[1]+.5,4000),t.name+' '+(x+815)+' '+(z+1034))
    assert.ok(ground.route(to[0]+.5,to[1]+.5,u,v,4000),'back: '+t.name)
  }
})

test('it ends on the way to the coral island, with both engineers named in the ledger', () => {
  assert.match(said(four.beats.find(b => b.kind === 'use' && b.place === 'ledger')),/Hà.*Tín/)
  assert.match(said(four.beats.at(-1)),/Đảo San Hô/)
  assert.equal(four.next,'Chương 5: Đảo San Hô')
})
