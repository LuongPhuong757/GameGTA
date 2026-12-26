// What is put away of the world and the blocks cleared for air
// (src/island/clearings.js): the houses left out of every tier, the parks in
// their place, and the story's own places untouched.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {clearings,cleared,FAR_PLACES} from '../src/island/clearings.js'
import {suppressor} from '../src/island/seams.js'
import {parks,contains} from '../src/island/park/shapes.js'
import {plantPark} from '../src/island/park/plant.js'
import {features} from '../src/island/park/features.js'
import {landmarks} from '../src/island/landmarks/index.js'
import {inside,centroid} from '../src/island/polygon.js'
import {ZONES} from '../src/island/sights/zones.js'
import {decodeFar} from '../src/island/format.js'
import {offshore} from '../src/island/offshore.js'
import {halong} from '../src/island/halong/index.js'
import {EDGE} from '../src/island/halong/layout.js'
import {abroad} from '../src/island/abroad/index.js'
import {further} from '../src/island/water/passage.js'
import {places} from '../src/game/routes/places/manhattan.js'
import {SITES} from '../src/soldier/posts.js'

const dir = new URL('../data/island/',import.meta.url), json = f => JSON.parse(readFileSync(new URL(f,dir)))
const bytes = gunzipSync(readFileSync(new URL(json('index.json').files.far,dir)))
const far = decodeFar(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))

test('each cleared block is a whole block of the plan, and loses its houses and no landmark',() => {
  assert.ok(clearings.length >= 12)
  const blocks = json('plan.json').blocks.rows, skip = suppressor(), old = suppressor(landmarks)
  const bins = new Set(landmarks.flatMap(l => l.bins ?? []).map(Number)), gone = clearings.map(() => 0)
  for (let b = 0; b < far.count; b++) {
    const ring = far.ring(b), [x,z] = centroid(ring)
    if (!cleared(x,z)) { assert.equal(skip(far.bin[b],ring),old(far.bin[b],ring)); continue }
    assert.ok(skip(far.bin[b],ring) && !bins.has(far.bin[b]))
    gone[clearings.findIndex(c => inside([c.ring],x,z))]++
  }
  assert.ok(gone.every(n => n > 0),gone.join())
  for (const {ring} of clearings) assert.ok(blocks.some(r => r[0].join() === ring.join()))
})

test('cleared ground is a park, planted and drawn on the maps, clear of the posts and the places',() => {
  const {list,central} = parks(), f = features(), green = offshore().filter(s => s.kind === 1)
  assert.equal(central.name,'Central Park')
  for (const {kind,ring,box} of clearings) {
    const [x,z] = centroid(ring), park = list.find(p => p.kind === kind && p.rings[0].length === ring.length && inside(p.rings,x,z))
    assert.ok(park && contains(x,z) && green.some(g => g.rings[0] === ring))
    assert.ok(plantPark(park).trees.length > {park:15,square:5,field:0}[kind],kind+' '+plantPark(park).trees.length)
    assert.ok((kind === 'field' ? f.fields : f.fountains).some(o => inside([ring],o.x,o.z)))
    for (const s of SITES) assert.ok(!inside([ring],s.x,s.z),s.id)
    for (const zone of Object.values(ZONES)) assert.ok(!inside([zone],x,z))
    assert.ok(box[2]-box[0] < 90)
  }
})

test('the far places are put away, the Matterhorn stays',() => {
  assert.equal(FAR_PLACES,false)
  assert.deepEqual([abroad(),further(),halong().length],[[],[],1])
  const [rock] = halong()
  assert.ok(rock.solids.length && rock.solids.every(s => s.x < 5000))
  for (const p of places) assert.ok(p[1] < EDGE-600,p[0])
  for (const name of ['Venice','Kyoto','Tháp Eiffel','Lâu đài Chillon','Đảo San Hô']) assert.ok(places.some(p => p[0] === name),name)
  assert.ok(offshore().every(s => s.rings[0].every((v,i) => i%2 || v < EDGE)))
})
