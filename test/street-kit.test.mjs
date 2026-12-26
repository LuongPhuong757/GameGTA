import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {readKit,vehicleGeometry,personGeometry,propGeometry} from '../src/render/kit.js'
import {PROPS} from '../src/island/manhattan/props.js'
import {kinds} from '../src/island/dress/index.js'
import {ROOMS,FRONTS,roomFor,frontUV} from '../src/island/saigon/fronts.js'
import {CELLS,words} from '../src/island/saigon/signs.js'
import {fileOf,direct} from '../worker/files.js'

const file = readFileSync('data/street/kit.bin')
const kit = readKit(file.buffer.slice(file.byteOffset,file.byteOffset+file.length))

test('every detailed model is whole: its corners, joints and wheels are ones it has',() => {
  const names = Object.keys(kit.meshes)
  for (const name of ['sedan','hatch','suv','mpv','cub','vino','vespa']) {
    const mesh = kit.meshes[name]
    assert.equal(mesh.lods.length,2,name)
    for (const lod of [0,1]) {
      const g = vehicleGeometry(kit,name,lod), n = g.attributes.position.count
      assert.ok(g.index.array.every(i => i < n),name)
      // On its wheels, facing +z, a vehicle's size.
      g.computeBoundingBox()
      assert.ok(Math.abs(g.boundingBox.min.y) < .06 && g.boundingBox.max.y < 2,name)
      assert.ok(g.attributes.surface.array.every(Number.isFinite))
      // Four numbers of colour would tell the shared paint another layout.
      assert.equal(g.attributes.color.itemSize,3)
    }
  }
  for (const name of names.filter(n => kit.meshes[n].skull)) {
    assert.equal(kit.meshes[name].lods.length,3,name)
    const g = personGeometry(kit,name,1), n = g.attributes.position.count, s = g.attributes.stitch.array
    assert.ok(g.index.array.every(i => i < n),name)
    for (let k = 0; k < n; k++) assert.ok(s[3*k] < 15 && s[3*k+1] < 15 && s[3*k+2] <= .51,name)
  }
  assert.ok(names.filter(n => n.startsWith('w-')).length >= 10)
})
test('a lighter drawing is lighter, and added blocks are drawn',() => {
  for (const [name,{lods}] of Object.entries(kit.meshes)) for (let k = 1; k < lods.length; k++) assert.ok(lods[k].index.length < lods[k-1].index.length/2,name)
  const plain = vehicleGeometry(kit,'cub',1), box = vehicleGeometry(kit,'cub',1,[[0,1,-.7,.4,.4,.4,3,0,true]])
  assert.equal(box.index.count,plain.index.count+36)
})
const own = readFileSync('data/street/newyork.bin')
const york = readKit(own.buffer.slice(own.byteOffset,own.byteOffset+own.length))
test('Manhattan\'s vehicles and props are whole, stand on the ground and are the size of the light ones',() => {
  for (const name of ['taxi','police','bus','truck','van','ambulance','sedan','suv','hatch','mpv']) {
    assert.equal(york.meshes[name].axles.length,2,name)
    const [front,back] = york.meshes[name].axles
    assert.ok(front[0]*back[0] < 0 && front[1] > .25 && front[1] < .6,name)
  }
  for (const model of [...Object.keys(york.meshes)]) for (const lod of [0,1]) {
    const g = propGeometry(york,model,lod), n = g.attributes.position.count
    assert.ok(g.index.array.every(i => i < n),model)
    assert.equal(g.attributes.color.itemSize,3)
    g.computeBoundingBox()
    assert.ok(Math.abs(g.boundingBox.min.y) < .08,model)
  }
  for (const [kind,[model]] of Object.entries(PROPS)) {
    assert.ok(kinds[kind],kind)
    assert.ok(york.meshes[model].size.every(v => v > .3 && v < 4),model)
  }
})
test('every signboard has a room behind it, and rooms keep clear of the boards on the sheet',() => {
  const rooms = new Set(Object.values(ROOMS))
  for (let k = 0; k < CELLS.count; k++) {
    assert.ok(rooms.has(roomFor(k)),words[k%words.length][0])
    assert.ok(CELLS.uv(k).every(v => v >= 0 && v <= 1))
  }
  assert.equal(roomFor(words.findIndex(w => w[0] === 'NHÀ THUỐC')),ROOMS.pharmacy)
  for (const cell of [...rooms,...Object.values(FRONTS)]) assert.ok(frontUV(cell)[0] >= 2 && Math.floor((frontUV(cell)[2]-2+.0001)/2) === cell)
})
test('the streets\' files are served, and their makers credited',() => {
  for (const name of ['surfaces.webp','kit.webp','people.webp','rooms.webp','kit.bin','newyork.bin','newyork.webp','newyork-props.webp']) {
    assert.ok(existsSync('data/street/'+name),name)
    assert.ok(fileOf('/street/'+name),name)
  }
  assert.ok(direct().some(([path]) => path === '/street/*.webp'))
  const credits = readFileSync('data/street/CREDITS.md','utf8')
  for (const who of ['comrade1280','harish58','minghau','Johannesofie','manoloescobedo22','8sianDude','own.guest','Daniel Zhabotinsky','Outlier Spa','Denko','Raphael Escamilla','Caboose3d','Bohdan Lvov','RBG_illustrations','Víctor Hernández','Spookyghostboo','Rocketbox','Poly Haven']) assert.ok(credits.includes(who),who)
})
