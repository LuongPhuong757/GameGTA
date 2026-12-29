import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createOrdnance} from '../src/ordnance/index.js'
import {newArms,createRifle} from '../src/soldier/rifle.js'
import {found} from '../src/ordnance/guns.js'

// A soldier with both long guns, grenades, and another gun at his feet.
function kitted() {
  const any=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k===Symbol.iterator?[][Symbol.iterator].bind([]):any(),apply:()=>undefined})
  const arms=newArms(),p=new T.Vector3(0,0,0),motor={position:p,velocity:new T.Vector3(),runSpeed:0,yaw:0,action:{mode:'ground'},street:()=>-19.2,feet:{below:()=>({y:0})},geo:{cast:(a,b)=>a.distanceTo(b),query:()=>[]}}
  const ctx={scene:new T.Scene(),camera:new T.PerspectiveCamera(),u:{night:{value:0}}},lens={yaw:0,pitch:0,arm:3,kick(){}}
  const foes={men:[],meet:()=>null,following:false},marks=any()
  const rifle=createRifle(ctx,arms);rifle.use(motor,lens,marks,foes)
  const geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial(),mesh=()=>new T.Mesh(geo,mat)
  const figure={root:new T.Group(),shapes:{gun:geo},steel:mat,body:mesh(),gun:mesh(),mag:mesh(),flash:mesh(),wear(){},dress(){}}
  const battle={health:100,tough:1},list=[],loot={list,add(kind,at){const l={kind,p:at.clone?.()??at,t:1,holds:{}};list.push(l);return l},leave(item,at){const l={kind:'gun',item,p:at.clone(),t:1,holds:{}};list.push(l);return l},lay(){return{}},step:()=>null,clear(){list.length=0}}
  const gear=createOrdnance({ctx,motor,lens,arms,rifle,figure,foes,wrecks:{cars:{near:()=>[],at:()=>null},burst(){}},blaze:any(),ground:{ready:false,paved:()=>false,open:()=>false,height:()=>0},battle,player:{down:false,struck(){}},loot,material:mat,plain:mat,say(){},loud(){}})
  gear.rack.take(found('rifle'));gear.rack.take(found('ak'));gear.pouch.now.grenade=3;gear.draw(0)
  loot.leave(found('smg'),new T.Vector3(.5,0,.5))
  const out={spots:[],back:new T.Matrix4(),gun:new T.Matrix4(),grip:new T.Quaternion(),reach:new T.Vector3(),palm:0};out.spots[0]=new T.Vector3()
  const tick=(input={})=>{const i={x:0,y:0,...input};gear.read(i);const a=gear.ready(1/60,i);gear.steady({});try{gear.step(1/60,out)}catch(e){if(!tick.e){tick.e=1;console.log('step:',e.message)}}return a}
  const run=(s,i)=>{for(let k=0;k<s*60;k++)tick(i)}
  return {gear,arms,run,tick}
}

// Asked for a gun while his arm was still coming down from a throw, he was
// left with no gun he could draw, till he fell.
test('a gun taken up right after a grenade is thrown leaves him able to draw and shoot', () => {
  for (const after of [.05,.2,.35,.5,.7]) {
    const {gear,arms,run,tick} = kitted()
    run(.5); tick({nade:1}); run(.4); run(.4,{trigger:1}); run(after)
    tick({use:1}); run(2)
    assert.equal(gear.weapon,'rifle')
    assert.ok(gear.fling < 0 && gear.rack.now >= 0,after+' s after')
    for (const n of [1,0]) { gear.draw(n); run(.5); assert.equal(gear.rack.now,n); assert.equal(arms.gun.id,gear.rack.held.id) }
    // With his arm down again he may have it, if he has not already.
    if (gear.rack.held.id !== 'smg') { tick({use:1}); run(1) }
    assert.equal(gear.rack.held.id,'smg')
    assert.equal(arms.gun.id,'smg')
  }
})

test('whoever comes late has a long gun and two magazines for each, and no more by standing there', () => {
  const {gear,run} = kitted()
  gear.strip()
  gear.equip()
  assert.ok(gear.rack.armed)
  for (const s of gear.rack.slots) if (s) assert.ok(s.left >= 2*gear.rack.sizeOf(s.id))
  const had = gear.rack.slots.map(s => s?.left)
  gear.rack.held.left = 0
  run(1)
  assert.equal(gear.rack.held.left,0)
  assert.ok(had[gear.rack.now] > 0)
})
