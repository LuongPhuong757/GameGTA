import test from 'node:test'
import assert from 'node:assert/strict'
import {kyoto,grand,made} from '../src/island/sights/kyoto.js'
import {GREAT} from '../src/island/sights/garden.js'
const fine = g => { const p = (g.attributes?.position ?? g.position).array; for (const v of p) if (!Number.isFinite(v)) return false; return p.length > 0 }

test('Kyoto keeps its solids however it is drawn, and its buildings stand apart from the ground',() => {
  const a = kyoto(), b = kyoto({plain:true})
  assert.deepEqual(a.solids,b.solids)
  assert.ok(a.near.indexCount/3 < 6e4,'only the ground and small things come at once')
  assert.ok(a.solids.some(s => s.camera !== false),'there is something to swing from')
})
for (const {name} of GREAT) test(`Kyoto's ${name}, near and far`,() => {
  const far = grand(name), near = made({k:name}), low = made({k:name,low:true})
  for (const m of [far,near,low]) assert.ok(fine(m.geometry ?? m))
})
