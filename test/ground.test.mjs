// The ground both maps draw (routes/ground.js): which streets stand out,
// their names as read, the street at a point, and what is in reach of it;
// and the district named under the corner map.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ground,weight,laned,streetName,CELL} from '../src/game/routes/ground.js'
import {readPlan} from '../src/island/plan.js'
import {places} from '../src/game/routes/places/saigon.js'

const plan=city=>readPlan(JSON.parse(readFileSync(new URL('../data/'+city+'/plan.json',import.meta.url))))

test('street names read as they are said',()=>{
  assert.deepEqual(['W 34 ST','E 42 ST','E 1 ST','W 11 ST','2 AVE','BROADWAY','FDR DR','Nguyễn Huệ','UNNAMED ST',''].map(streetName),
    ['W 34th St','E 42nd St','E 1st St','W 11th St','2nd Ave','Broadway','FDR Dr','Nguyễn Huệ','',''])
})

test('avenues and highways stand out, and in Saigon the streets with lanes',()=>{
  assert.deepEqual([{cls:0,width:9},{cls:1,width:18},{cls:0,width:15.8},{cls:3,width:8}].map(s=>weight(s)),[0,1,1,2])
  const main=laned(plan('saigon').streets)
  for(const name of ['Nguyễn Huệ','Lê Lợi','Hàm Nghi','Võ Văn Kiệt'])assert(main.has(name),name)
  assert(![...main].some(n=>/^Hẻm/.test(n)))
})

test('the street at a point is the one beside it, in both cities',()=>{
  const ny=ground({plan:plan('island')}),sg=ground({plan:plan('saigon'),grid:false})
  assert.equal(ny.street(47,-247),'W 34th St')
  assert.equal(sg.street(-300,-330),sg.street(-300,-330,sg.street(-300,-330)))
  assert.notEqual(sg.street(-692,-93),'')
  // Far out of the city there is none.
  assert.equal(ny.street(1e5,1e5),'')
})

test('a long street and a wide block are found from any square they cross',()=>{
  const g=ground({plan:{streets:[{cls:1,width:10,name:'LONG AVE',points:[0,10,2000,10]}],blocks:[{outline:[0,20,900,20,900,400,0,400]}]},
    blocks:new Float32Array([1500,50,10,10,0,120])})
  for(const x of [5,700,1400,1990])assert.equal(g.street(x,12),'Long Ave')
  assert(g.within(CELL*2+5,100,CELL*2+5,100).some(c=>c.lots.length))
  assert.equal(g.count(g.within(1500,50,1500,50)) > 0,true)
  assert.deepEqual(g.box,[1500-Math.hypot(10,10),50-Math.hypot(10,10),1500+Math.hypot(10,10),50+Math.hypot(10,10)])
})

test('the places have a district each, so the line under the map is never bare in the middle',()=>{
  for(const [name,x,z,kind] of places)if(kind==='sight')
    assert(places.some(p=>p[3]==='area'&&Math.hypot(p[1]-x,p[2]-z)<2600),name)
})
