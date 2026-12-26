// Saigon: the third city, built by the island's engine from OpenStreetMap
// data (tools/saigon). Its files, its sights and its race.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {fileOf} from '../worker/files.js'
import {entries} from '../src/island/saigon/index.js'
import {towers} from '../src/island/saigon/towers.js'
import {sights} from '../src/island/saigon/colonial.js'
import {decodeTile} from '../src/island/format.js'
import {groundAt} from '../src/island/landmarks/kit.js'
import * as saigon from '../src/game/routes/saigon.js'
import * as island from '../src/game/routes/manhattan.js'

const data=new URL('../data/saigon/',import.meta.url)

test('every tile Saigon lists is there, and reads back',()=>{
  const files=new Set(readdirSync(data)),text=readFileSync(new URL('index.json',data),'utf8')
  const named=[...new Set(text.match(/[\w-]+\.bin/g))]
  for(const name of named)assert.ok(files.has(name),name)
  const tiles=[...files].filter(f=>f.startsWith('t-')||/^t\d/.test(f))
  assert.ok(tiles.length>1000,String(tiles.length))
  let count=0
  for(const name of tiles.slice(0,60)){
    const bytes=gunzipSync(readFileSync(new URL(name,data)))
    count+=decodeTile(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)).count
  }
  assert.ok(count>0)
})

test('the Worker serves Saigon\'s files as it does the island\'s',()=>{
  const [tile]=readdirSync(data).filter(f=>f.endsWith('.bin'))
  for(const file of ['index.json','plan.json',tile])assert.deepEqual(fileOf('/saigon/'+file).type,fileOf('/island/'+file).type,file)
})

test('Saigon\'s sights build, with bodies to land on',()=>{
  assert.equal(new Set(entries.map(e=>e.id)).size,entries.length)
  for(const e of [...towers,...sights]){
    const {shapes,near,far}=e.build()
    assert.ok(shapes.length&&(near.walls||near.trim)&&far,e.name)
    assert.ok(shapes.every(s=>[s.x,s.y,s.z,s.w,s.h,s.d].every(Number.isFinite)),e.name)
  }
})

test('the race starts on Bitexco\'s helipad and has a key of its own',()=>{
  const {shapes}=towers.find(t=>t.start).build(),{x,y,z}=saigon.start
  assert.ok(Math.abs(groundAt(shapes,x,z)-y)<.2,String(groundAt(shapes,x,z)))
  assert.deepEqual(Object.keys(saigon).sort(),Object.keys(island).sort())
  assert.notEqual(saigon.version.split('-')[0],island.version.split('-')[0])
  assert.equal(saigon.legs.at(-1).end,saigon.rings.length-1)
  for(const [i] of saigon.rings.entries())assert.ok(Math.abs(Math.hypot(...saigon.facing(i))-1)<1e-9)
})
