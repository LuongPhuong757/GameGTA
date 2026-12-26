// Saigon's streets and old centre: its cars and motorbikes, what stands on
// its pavements, the landmarks round the walking street, and roofs that
// are stood on and not in.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readPlan} from '../src/island/plan.js'
import {traffic} from '../src/island/traffic/routes.js'
import {kerbBodies} from '../src/island/traffic/index.js'
import {localise,models} from '../src/island/saigon/fleet.js'
import {convoy,dodge,ROOM} from '../src/island/saigon/bikes.js'
import {drive,halfLength} from '../src/world/street/fleet.js'
import {RIDES,rideModel} from '../src/island/saigon/moto.js'
import {centre} from '../src/island/saigon/centre.js'
import {towers} from '../src/island/saigon/towers.js'
import {sights} from '../src/island/saigon/colonial.js'
import {TILE} from '../src/island/format.js'
import {WALK,onWalk} from '../src/island/saigon/walk.js'
import {SITES} from '../src/island/saigon/data.js'
import {STREETLIFE,furnishSaigon} from '../src/island/saigon/kerb.js'
import {kinds} from '../src/island/saigon/stalls.js'
import {Instances,Footprints} from '../src/island/dress/common.js'
import {Site,paint} from '../src/island/saigon/site.js'
import {carShape} from '../src/world/street/motors/car.js'
import {random} from '../src/island/style.js'

const plan=readPlan(JSON.parse(readFileSync(new URL('../data/saigon/plan.json',import.meta.url))))
const made=localise(traffic(plan)), {bikes,paths}=convoy(made.paths,{busy:.62})
const long=type=>models[type]?models[type].size[2]/2:halfLength(type)

test('Saigon\'s cars are numbered in order, and every make is known',()=>{
  made.cars.forEach((c,i)=>assert.equal(c.id,i))
  const known=new Set([...Object.keys(models),'sedan','van','bus','truck'])
  for(const c of [...made.cars,...made.parked])assert.ok(known.has(c.type),c.type)
  assert.ok(!made.cars.some(c=>c.type==='taxi'))
  const {keys,at}=kerbBodies(made.parked.slice(0,50),models)
  for(const key of keys)for(const b of at(key))assert.ok(b.slice(0,7).every(Number.isFinite))
})

test('a make of a map\'s own changes only what it names',()=>{
  const plain=carShape('wagon',0),own=carShape('wagon',{base:0,roofY:1.76})
  assert.equal(own.roofY,1.76)
  assert.equal(own.length,plain.length)
})

test('no motorbike waits inside a car or another bike',()=>{
  let pairs=0
  made.paths.forEach((p,k)=>{
    const cars=new Map(p.groups.map(g=>[g.n,g.line]))
    for(const g of paths[k].groups){
      for(const b of g.line){
        for(const c of cars.get(g.n))if(Math.abs(b.offset-c.offset)<long(c.type)+.9){pairs++;assert.ok(Math.abs(b.side)>1.25,`${b.side} beside a ${c.type}`)}
        assert.ok(b.offset<30.5)
      }
      for(let i=1;i<g.line.length;i++){const a=g.line[i-1],b=g.line[i];assert.ok(Math.abs(a.offset-b.offset)>1.2||Math.abs(a.side-b.side)>.6)}
    }
  })
  assert.ok(pairs>1000)
})

test('about 150 to 250 motorbikes are round the player in the old centre',()=>{
  const positions=drive(paths),out=new Float32Array(4*bikes.length),active=[]
  let sum=0,n=0
  for(const [x,z] of [[-100,-300],[-400,-400],[-640,-60],[150,-250]])for(const t of [40,51,65,78]){
    positions(out,t,null,null,null,{x,z},150,active)
    sum+=active.length;n++
  }
  assert.ok(sum/n>130&&sum/n<260,String(sum/n))
})

test('a motorbike goes round whoever stands in its way, and only then',()=>{
  for(const side of [-1,0,1.36])for(let across=-3;across<=3;across+=.25){
    const swerve=dodge(5,across,side)
    if(Math.abs(across-side)>=ROOM)assert.equal(swerve,0)
    else assert.ok(Math.abs(across-side-swerve)>=ROOM-1e-9)
  }
  assert.equal(dodge(-3,0),0)
  assert.equal(dodge(14,0),0)
})

test('the landmarks of the old centre build and leave no hole in the numbers',()=>{
  const bins=centre.flatMap(e=>e.bins)
  assert.equal(new Set(bins).size,bins.length)
  for(const b of bins)assert.ok(SITES[b],`no outline for ${b}`)
  for(const e of centre){
    const {near,far,shapes}=e.build()
    assert.ok(far?.attributes.position.count,e.id)
    for(const g of Object.values(near))if(g)assert.ok(g.attributes.position.array.every(Number.isFinite),e.id)
    assert.ok(shapes.length&&shapes.every(s=>[s.x,s.y,s.z,s.w,s.h,s.d].every(Number.isFinite)&&s.h>0),e.id)
  }
})

test('every landmark stands on a tile that comes, or it would never be seen close',()=>{
  const tiles=new Set(JSON.parse(readFileSync(new URL('../data/saigon/index.json',import.meta.url))).tiles.map(e=>e[0]+','+e[1]))
  for(const e of [...towers,...sights,...centre])assert.ok(tiles.has(Math.floor(e.at[0]/TILE)+','+Math.floor(e.at[1]/TILE)),e.id)
})

test('the walking street is clear of the roads on both sides of it',()=>{
  const {from,way,t0,t1,half,d}=WALK
  assert.ok(onWalk(from[0]+way[0]*300,from[1]+way[1]*300))
  assert.ok(!onWalk(from[0],from[1]))
  // No street with traffic runs through its middle.
  for(const s of plan.streets){
    if(s.oneway===2)continue
    for(let k=0;k+3<s.points.length;k+=2)for(let q=0;q<=20;q++){
      const x=s.points[k]+(s.points[k+2]-s.points[k])*q/20,z=s.points[k+1]+(s.points[k+3]-s.points[k+1])*q/20
      assert.ok(!onWalk(x,z,-half+3),`${s.name} at ${x|0},${z|0}`)
    }
  }
  assert.ok(t1-t0>500&&Math.abs(d)<3)
})

test('the pavements get their bikes and stalls, on the pavement and off the walk',()=>{
  const out=Object.fromEntries(STREETLIFE.map(k=>[k,new Instances()])),shapes=[]
  const street={kind:1,width:10,points:[2000,2000,2200,2000]}
  furnishSaigon([street],new Footprints([]),-19.2,random(7),out,shapes)
  assert.ok(out.moto.count+out.wave.count>40)
  for(const k of STREETLIFE){
    assert.ok(kinds[k].geometry().attributes.position.count,k)
    for(let i=0;i<out[k].count;i++)assert.ok(Math.abs(Math.abs(out[k].data[8*i+2]-2000)-6.18)<.01)
  }
  const [a,b]=[WALK.from[0]+WALK.way[0]*100,WALK.from[1]+WALK.way[1]*100],n=Object.values(out).reduce((s,o)=>s+o.count,0)
  furnishSaigon([{kind:1,width:10,points:[a,b,a+WALK.way[0]*300,b+WALK.way[1]*300]}],new Footprints([]),-19.2,random(7),out,shapes)
  assert.equal(Object.values(out).reduce((s,o)=>s+o.count,0),n)
})

test('the riders are lighter from afar',()=>{
  for(const k of RIDES){
    const [a,b,c]=[0,1,2].map(l=>rideModel(k,l).indexCount/3)
    assert.ok(a<2200&&b<a/2&&c<160,`${k} ${a} ${b} ${c}`)
  }
})

test('a gentle roof is stood on, not in',()=>{
  const s=new Site(0,0),y=v=>(18-v)/18*6
  s.roof(0,0,60,36,0,6,40,0,paint(0xffffff,'zinc'))
  const {shapes}=s.done()
  for(const v of [2,6,10,14]){
    let top=-Infinity
    for(const b of shapes)if(Math.abs(v-b.z)<=b.d/2&&Math.abs(0-b.x)<=b.w/2)top=Math.max(top,b.y+b.h/2+19.2)
    assert.ok(Math.abs(top-y(v))<.75,`${v}: ${top} for ${y(v)}`)
  }
})

test('no car is parked on the walking street',()=>{
  assert.equal(made.parked.filter(c=>onWalk(c.x,c.z,1.6)).length,0)
})

test('the lights keep the traffic\'s clock: most of it enters a crossing on green or amber',async()=>{
  const {lit}=await import('../src/island/saigon/lens.js')
  assert.deepEqual([0,13,20,29].map(t=>lit(t,0)),[2,1,0,0])
  assert.equal(lit(0,15),0)
  const cell=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20), near=new Map()
  for(const j of plan.junctions)if(j.streets.length>2){const k=cell(j.x,j.z);if(!near.has(k))near.set(k,[]);near.get(k).push(j)}
  const n=made.cars.length,at=drive(made.paths),p=new Float32Array(4*n),v=new Float32Array(n)
  let go=0,all=0
  for(let t=300;t<330;t+=1.5){
    at(p,t,null,v,null)
    for(let i=0;i<n;i++){
      if(v[i]<2)continue
      const [x,z,dx,dz]=p.subarray(4*i,4*i+4)
      for(const a of [-20,0,20])for(const b of [-20,0,20])for(const j of near.get(cell(x+a,z+b))??[]){
        const along=(j.x-x)*dx+(j.z-z)*dz
        if(along<4||along>7||Math.abs((j.z-z)*dx-(j.x-x)*dz)>6)continue
        all++;if(lit(t,j.phase[Math.abs(dz)>Math.abs(dx)?1:0]))go++
      }
    }
  }
  assert.ok(all>1000&&go/all>.75,`${go} of ${all}`)
})
