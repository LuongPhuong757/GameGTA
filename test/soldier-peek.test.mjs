import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {createRifle,newArms} from '../src/soldier/rifle.js'
import {OUT,pivotOf} from '../src/soldier/stance.js'
import {geometry} from '../src/game/motion/geometry.js'

// A wall right before him that ends a little to his right, and one of the
// enemy ten metres off, just past its corner. He looks along -z.
function corner(lean, eye) {
  const geo = geometry({shapes:[{x:-3.4,y:1.5,z:-1.2,w:8,h:3,d:.4,yaw:0}]},new Vector3()), camera = new PerspectiveCamera(), arms = newArms(), shots = [], wounds = []
  camera.position.set(eye,1.5,2)
  camera.updateMatrixWorld()
  const lens = {yaw:0,arm:2.1,kick() {}}, motor = {position:new Vector3(0,0,0),velocity:new Vector3(),runSpeed:0,action:{mode:'ground'},geo,street:() => 0}
  const foes = {meet(o,d,most) { const t = (-10-o.z)/d.z; return t > 0 && t < most && Math.abs(o.x+d.x*t-eye) < .4 ? {d:t,man:{},damage:30,part:'chest'} : null },wound(p) { wounds.push(p); return false }}
  const rifle = createRifle({camera},arms)
  rifle.use(motor,lens,{shot:(m,at) => shots.push(at.clone()),hit() {},brass() {},clear() {}},foes,() => {})
  Object.assign(arms,{up:1,ready:true,spread:0,low:{...arms.low,lean}})
  // The barrel, still behind the wall.
  const gun = new Matrix4().makeTranslation(.35,1.4,-.4).multiply(new Matrix4())
  const [x,y,z] = arms.gun.muzzle
  gun.multiply(new Matrix4().makeTranslation(-x,-y,-z))
  return {arms,wounds,shots,fire() { arms.spread = 0; rifle.hold(1/60,{trigger:true,sights:true}); arms.spread = 0; rifle.step(1/60,{trigger:true},gun,gun) }}
}

test('leaning out past a corner, the round goes where the eye sees, though the barrel is behind it', () => {
  assert.ok(pivotOf(newArms().low) > 1)
  const s = corner(1,.42+OUT)
  s.fire()
  assert.equal(s.arms.shut,false)
  assert.ok(s.wounds.length === 1,'he was hit')
})
test('not leaning, the barrel is stopped by the wall, and the crosshair says so', () => {
  const s = corner(0,.88)
  s.fire()
  assert.equal(s.wounds.length,0)
  assert.ok(s.shots[0].z > -1.3)
  assert.equal(s.arms.shut,true)
})
test('leaning is no way through a wall', () => {
  const s = corner(1,.2)
  s.fire()
  assert.equal(s.wounds.length,0)
})
