import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import sharp from 'sharp'
import {FACES,TALL,TILES,WIDE,faceOf} from '../src/soldier/faces.js'
import {HEROES} from '../src/soldier/heroes.js'
import {readCast} from '../src/soldier/asset.js'
import {chapterOf} from '../src/soldier/story/chapters.js'
import {WEARS} from '../src/squad/looks.js'

const file = name => new URL('../data/street/'+name,import.meta.url)
// Every pair of texts whose first is a name, wherever a chapter has it.
function speakers(o, out = new Set(), seen = new Set()) {
  if (!o || typeof o !== 'object' || seen.has(o)) return out
  seen.add(o)
  if (Array.isArray(o) && typeof o[0] === 'string' && typeof o[1] === 'string' && /^\p{Lu}/u.test(o[0]) && /\s/.test(o[1])) out.add(o[0])
  for (const v of Object.values(o)) speakers(v,out,seen)
  return out
}
test('everyone who speaks in any chapter has a face', () => {
  const all = new Set()
  for (let n = 1; n <= 10; n++) speakers(chapterOf(n),all)
  assert.ok(all.size > 12)
  assert.deepEqual([...all].filter(who => who !== 'Cắt' && !FACES[who]),[])
})
test('the faces are where the one picture has them, and the players\' own is that of the character chosen', async () => {
  const {width,height} = await sharp(readFileSync(file('faces.webp'))).metadata()
  assert.equal(width/WIDE,height/TALL)
  for (const [tile] of Object.values(FACES)) assert.ok(TILES.includes(tile),tile)
  const own = WEARS.who.map((_,who) => faceOf('Cắt',{who,hue:'#123456'}))
  assert.equal(new Set(own.map(f => f.x+' '+f.y)).size,WEARS.who.length)
  assert.equal(own[0].colour,'#123456')
  assert.deepEqual(faceOf('ai đó'),faceOf('x'))
})
test('the story\'s own have bodies on the sixteen joints of the city\'s people, Khôi on the soldier\'s', () => {
  for (const id of [...Object.values(HEROES),'khoi']) {
    for (const end of ['.webp','-n.webp']) assert.ok(existsSync(file('cast-'+id+end)),id+end)
    const b = readFileSync(file('cast-'+id+'.bin')), g = readCast(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)), n = g.attributes.position.count
    const {skinIndex,skinWeight,uv} = g.attributes, most = Math.max(...skinIndex.array)
    assert.ok(id === 'khoi' ? most > 16 : most < 16,id+' '+most)
    for (let k = 0; k < n; k++) { let w = 0; for (let c = 0; c < 4; c++) w += skinWeight.array[k*4+c]; assert.equal(w,255) }
    assert.ok(uv.count === n && Math.max(...g.index.array) < n)
    g.computeBoundingBox()
    const {min,max} = g.boundingBox
    assert.ok(min.y > -.03 && max.y > 1.7 && max.y < 1.95,id+' '+min.y+' '+max.y)
  }
})
