// What is in the soldier's hands (src/soldier/index.js): which of his guns,
// what he throws and its arc, the launcher in place of a gun, what heals him,
// what lies about to pick up, and where it all goes off (soldier/wrecks.js,
// clouds.js).
import * as T from 'three'
import {AIDS,BLASTS,BOX,MARKSMAN,NADES,NAMES,armourOf,createPouch,gunOf,knownOf,leaves,parcel,roundsOf} from './supply.js'
import {COMMON,GUNS,RARE,createRack,found} from './guns.js'
import {LEVELS,TITLES,WORN,createArmour,piece} from './armour.js'
import {FLASH,glare} from './daze.js'
import {dressGun} from './armory.js'
import {createClouds} from './clouds.js'
import {trial} from '../soldier/trial.js'
import {forSquad} from '../soldier/growth.js'
import {gunOf as shoulder,headOf} from '../soldier/stance.js'
import {createKnife} from './knife.js'
import {toss,lob,launch,fly,arc,FAR as REACHES,RUNUP,STEP,SIZE} from './flight.js'
import {bottle,can,grenade,launcher,rocket,stunner,tnt,BORE,MUZZLE} from './models.js'

const REACH = 5.5, FLOOR = -19.2, WIND = .24, FLING = .62, LET = .36, LOAD = 2.1, DOTS = 40, FLYING = 8
// Boxes along the streets: a new one once he has come this far from where
// the last was put out, some way ahead.
const APART = 150, BOXES = [26,58]
// TNT: seconds to get away, how large the blast (../soldier/breaks.js), and
// how far before him he sets it.
export const FUSE = 5, BOOM = 1.8
const LAID = 8, REACHED = .75
// How near a gun must be to be changed for the one in his hands; how long it
// takes to have another gun up; how often what he has is written down.
const AT_HAND = 1.9, DRAW = .30, KEEP = 4
const V = () => new T.Vector3()
// With fewer rounds than for so many men, all that lies about is his as ever.
const LOW = 5

// `story`: the chapter's gifts, beat by beat (story/one.js), and what is
// known by then; without one all is to be had from the start. `keep`: where
// what he has is written down (guns.js, shelves), if at all; `later`: this is
// no beginning, he is not to be without a long gun and some armour.
export function createOrdnance({ctx, motor, lens, arms, rifle, figure, foes, wrecks, blaze, ground, battle, player, story = null, crates = [], loot, material, plain, say, loud, keep = null, later = false, covers = null, breaks = null, tanks = null, among = () => 1}) {
  const pouch = createPouch(), rack = createRack(keep?.guns), armour = createArmour(keep?.armour)
  if (later && !rack.armed) { rack.take(found('rifle')); rack.now = rack.first; for (const kind of WORN) if (!armour[kind]) armour.wear(piece(kind,1)) }
  armour.broke = kind => { battle.news = {head:(kind === 'vest' ? 'Áo giáp' : 'Mũ')+' đã hỏng',line:'Tìm thùng đồ hoặc hạ lính để nhặt cái khác',time:2.2}; say('dry') }
  const gear = {pouch,loot,rack,armour,dazed:{left:0,full:0},nade:'grenade',aid:null,offer:null,weapon:'rifle',wind:0,fling:-1,load:-1,flying:[],charges:[],covers,mark:null,allowed:[],input:null,held:false,mute:false,quiet:{trigger:false,sights:false}}
  const mesh = (g, name) => {
    const o = new T.Mesh(g,material)
    Object.assign(o,{name,matrixAutoUpdate:false,frustumCulled:false,visible:false})
    o.userData.dynamic = true
    return o
  }
  const tube = mesh(launcher(),'Launcher'), round = mesh(rocket(),'Rocket'), hand = mesh(grenade(),'Grenade')
  const first = {gun:figure.shapes.gun,steel:figure.steel}, slung = [0,1].map(k => { const o = mesh(first.gun,'Gun on the back '+k); o.material = first.steel; return o })
  const inHand = {grenade:hand.geometry,fire:bottle(),smoke:can(),flash:stunner()}
  figure.root.add(tube,round,...slung,hand)
  const many = (g, name, n) => {
    const o = new T.InstancedMesh(g,material,n)
    Object.assign(o,{name,frustumCulled:false,visible:false,count:0})
    o.userData.dynamic = true
    ctx.scene.add(o)
    return o
  }
  const thrown = {grenade:many(grenade().scale(1.35,1.35,1.35),'Thrown',FLYING),fire:many(bottle().scale(1.2,1.2,1.2),'Thrown fire',FLYING),smoke:many(can().scale(1.25,1.25,1.25),'Thrown smoke',FLYING),flash:many(stunner().scale(1.35,1.35,1.35),'Thrown stunner',FLYING)}
  const laid_ = many(tnt().scale(1.15,1.15,1.15),'TNT',LAID)
  const rockets = many(rocket().translate(-BORE[0],-BORE[1],-MUZZLE-.15),'Rockets',FLYING)
  const dots = many(new T.SphereGeometry(1,8,6),'Arc',DOTS)
  dots.material = new T.ShaderMaterial({name:'Arc',vertexShader:'void main(){ gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader:'void main(){ gl_FragColor=vec4(1.,.80,.26,1.); }'})
  // Where it will go off: all is lost inside the inner ring, and hardly
  // anything is felt past the outer.
  const ring = new T.Mesh(new T.PlaneGeometry(2*REACH,2*REACH).rotateX(-Math.PI/2),(ctx.mark ?? (m => Object.assign(m,{transparent:true,depthWrite:false})))(new T.ShaderMaterial({name:'Landing',
    uniforms:{hue:{value:new T.Color()},beat:{value:0}},vertexShader:'varying vec2 at_; void main(){ at_=position.xz; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader:`uniform vec3 hue; uniform float beat; varying vec2 at_;
void main(){ float r=length(at_),w=max(.05,fwidth(r)*1.4);
  float a=.95*(1.-smoothstep(w*.5,w,abs(r-2.2)))+.6*(1.-smoothstep(w*.5,w,abs(r-${REACH-.3})))+(r<2.2?.26+.08*beat:r<${REACH-.3}?.10:0.);
  if(a<.01)discard; gl_FragColor=vec4(hue,min(1.,a)); }`})))
  Object.assign(ring,{name:'Landing',visible:false,frustumCulled:false,renderOrder:4})
  ring.material.depthTest = false
  ring.userData.dynamic = true
  ctx.scene.add(ring)
  const way = V(), from = V(), a = V(), b = V(), c = V(), m = new T.Matrix4(), q = new T.Quaternion(), one = V().setScalar(1), z = V().set(0,0,1)

  const solid = (o, d, most) => rifle.trace(o,d,most)
  const orMan = (o, d, most) => {
    const hit = solid(o,d,most), prey = foes.meet(o,d,hit?.d ?? most)
    return prey ? {d:prey.d,n:d.clone().negate()} : hit
  }
  const swim = () => motor.action.mode === 'swim'
  const below = (x, y, z) => motor.feet.below(x,y,z,40)?.y ?? null
  // A gun up on his back beside the first: a hand's breadth over, and turned.
  const beside = new T.Matrix4().compose(V().set(.075,.02,-.035),q.setFromAxisAngle(z,.5).clone(),one)
  q.identity()
  const clouds = createClouds({ctx,blaze,foes,motor,player,below,loud,
    scorch(man, damage, by) {
      const p = man.march.position
      gear.blame(by,() => { const prey = {man,part:'fire',damage,at:a.copy(p).setY(p.y+.9).clone()}; battle.hit(prey,foes.wound(prey,b.set(0,.3,0)),!by) })
    },
    singe:(damage, at) => player.struck(damage,{march:{position:at.clone()}}),
    heat(at, r) { for (const car of wrecks.cars.near(at.x,at.z,r+1)) if (!car.gone && !car.burnt) wrecks.hurt(car,3.2) }})
  foes.veil = clouds.veil
  foes.hot = clouds.hot
  // Where a throw leaves the hand: over the right shoulder, unless a wall is
  // there.
  function origin() {
    way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
    a.copy(motor.position).y += headOf(arms.low)
    b.set(Math.cos(lens.yaw)*.2-Math.sin(lens.yaw)*.25,.36,-Math.sin(lens.yaw)*.2-Math.cos(lens.yaw)*.25)
    const l = b.length()
    b.divideScalar(l)
    const hit = solid(a,b,l+.08)
    return from.copy(a).addScaledVector(b,hit ? Math.max(0,hit.d-.1) : l)
  }
  // How to throw for it to come down where the middle of the picture is, by
  // the feet of a man there, or as near that as an arm can. Running that way
  // it goes farther.
  function throwing() {
    const o = origin(), {velocity:pace} = motor, FAR = REACHES+RUNUP*Math.max(0,-pace.x*Math.sin(lens.yaw)-pace.z*Math.cos(lens.yaw))
    c.copy(arms.point)
    let x = c.x-o.x, z = c.z-o.z
    const l = Math.hypot(x,z), far = Math.min(FAR,Math.max(l,2.5))
    if (l > FAR || arms.on || l < 2.5) {
      if (l < .2) { x = -Math.sin(lens.yaw); z = -Math.cos(lens.yaw) } else { x /= l; z /= l }
      c.x = o.x+x*far; c.z = o.z+z*far
      c.y = motor.feet.below(c.x,(l > FAR ? o.y+1 : c.y)+.3,c.z,60)?.y ?? FLOOR
    }
    return lob(o,c,gear.nade)
  }
  // ---- which gun --------------------------------------------------------
  function draw(n, quiet = false) {
    if (player.down) return
    if (gear.fling >= 0 || knife.fling >= 0) return
    if (gear.weapon !== 'rifle') { gear.weapon = 'rifle'; gear.load = -1; gear.held = false; gear.wind = 0 } else if (n === rack.now && rack.held === arms.slot) return
    if (!rack.draw(n)) { say('dry'); battle.news = {head:'Chưa có súng ở ô '+(n+1),line:'Nhặt súng rơi trên đường hoặc trong thùng đồ',time:1.8}; return }
    rifle.take(rack.held,rack.sizeOf(rack.held.id))
    figure.wear(rack.held.id)
    figure.flash?.position.fromArray(arms.gun.muzzle)
    gear.drawing = DRAW
    if (!quiet) say('swap')
  }
  // Round the guns he has, for one button.
  function cycle() { if (gear.weapon !== 'rifle') return draw(rack.now); for (let k = 1; k < 3; k++) if (rack.slots[(rack.now+k)%3]) return draw((rack.now+k)%3) }
  // `asked`: at his word, not in passing.
  function pickUp(l, asked = false) {
    const {id} = l.item, {name} = GUNS[id], was = rack.held, bare = !rack.armed && GUNS[id].kind === 'main', got = rack.take(l.item)
    loot.list.splice(loot.list.indexOf(l),1)
    if (got.rounds !== undefined) { say('pick'); battle.news = {head:'+'+got.rounds+' viên '+name,line:'',time:1.2}; return }
    // The one it is changed for stays where this one lay.
    if (got.gave) loot.leave(got.gave,l.p)
    // In passing it goes on his back, if the dagger or a grenade is in his hand.
    if (gear.weapon !== 'rifle' && !asked) { if (bare) { rack.now = rack.last = got.slot } say('pick') }
    else if (got.gave === was || GUNS[id].rare || bare) { gear.weapon = 'rifle'; rack.now = -1; draw(got.slot) } else say('pick')
    battle.news = {head:'Đã nhặt '+name,line:GUNS[id].scope ? 'Giữ chuột phải để ngắm · lăn chuột phóng to · Shift nín thở' : GUNS[id].spin ? 'Giữ chuột trái, nòng quay một nhịp rồi mới bắn' : 'Bấm '+(got.slot+1)+' để cầm súng này',time:3}
    rack.save()
  }
  // What lies at his feet: rounds and an empty place are filled at once; for
  // the rest he is asked.
  function guns() {
    gear.offer = null
    // Not till his arm has come down from a throw: no gun can be drawn before.
    if (player.down || gear.away || gear.fling >= 0 || knife.fling >= 0) return
    let near = AT_HAND
    for (const l of [...loot.list]) {
      if (l.kind !== 'gun' || l.t < .5) continue
      const d = Math.hypot(l.p.x-motor.position.x,l.p.z-motor.position.z)
      if (d > near || Math.abs(l.p.y-motor.position.y) > 2) continue
      const fit = rack.fits(l.item)
      if (fit === 'rounds') { if (d < 1.4 && rack.slots.find(s => s?.id === l.item.id).left < rack.mostOf(l.item.id)) pickUp(l); continue }
      if (fit === 'free' && d < 1.4) { pickUp(l); continue }
      near = d
      gear.offer = l
    }
  }
  // ---- what heals -------------------------------------------------------
  function heal(kind) {
    if (player.down || gear.away || gear.aid) return
    const {time} = AIDS[kind]
    if (pouch.now[kind] < 1) { say('dry'); battle.news = {head:'Hết '+NAMES[kind],line:'Hạ lính hoặc tìm thùng đồ để nhặt',time:1.6}; return }
    if (battle.health >= 100) { battle.news = {head:'Máu đang đầy',line:'',time:1.1}; return }
    if (swim()) { battle.news = {head:'Lên bờ rồi mới băng bó được',line:'',time:1.4}; return }
    if (kind === 'medkit' && motor.runSpeed > .6) battle.news = {head:'Đứng yên để dùng túi cứu thương',line:'',time:1.4}
    gear.aid = {kind,t:0,time,wait:.5}
    say(kind === 'medkit' ? 'kit' : 'wrap')
  }
  function left(why) { gear.aid = null; battle.news = {head:'Dừng băng bó',line:why,time:1.3} }
  function mend(dt, input) {
    const {aid} = gear
    if (!aid) return
    const {still,mend:more} = AIDS[aid.kind]
    if (player.down || swim()) { gear.aid = null; return }
    if (input.trigger || input.nade) return left('')
    // A moment to come to a stand.
    if (still && motor.runSpeed > .8 && (aid.wait -= dt) <= 0) return left('Bạn đã di chuyển')
    if ((aid.t += dt) < aid.time) return
    pouch.spend(aid.kind)
    gear.aid = null
    battle.health = Math.min(100,battle.health+more)
    battle.news = {head:'+'+Math.round(more*battle.tough)+' máu',line:'',time:1.1}
    say('heal')
  }
  // Hit: one who stands still for it has to begin again.
  const stung = () => { if (gear.aid && AIDS[gear.aid.kind].still) left('Bạn bị bắn trúng') }
  // What he asks before he moves: with a bandage in his hands he only walks.
  let asks = false
  function read(input) {
    const use = !!input.use
    if (gear.offer) { if (use && !asks) gear.wants = true; input.use = 0 }
    asks = use
    // Stunned he can hardly keep his feet.
    if (arms.shaky > .35) input.run = input.jump = input.jumpDown = 0
    if (gear.aid) { input.run = input.jump = input.jumpDown = 0; if (!AIDS[gear.aid.kind].still) input.walk = 1 }
  }
  // ---- what he sets down --------------------------------------------------
  const able = () => !player.down && !gear.away && !swim() && ['ground','land'].includes(motor.action.mode)
  const refuse = (head, line = '') => { say('dry'); battle.news = {head,line,time:1.6} }
  // TNT at his feet, against whatever is before him.
  function plant() {
    if (player.down || gear.away) return
    if (pouch.now.tnt < 1) return refuse('Chưa có TNT','Tìm trong thùng đồ của địch')
    if (!able()) return refuse('Đứng trên mặt đất mới đặt được TNT')
    way.set(-Math.sin(lens.yaw),0,-Math.cos(lens.yaw))
    a.copy(motor.position).y += .5
    const hit = solid(a,way,REACHED+.15), far = hit ? Math.max(.1,hit.d-.16) : REACHED
    const x = motor.position.x+way.x*far, z = motor.position.z+way.z*far, y = below(x,motor.position.y+.6,z) ?? motor.position.y
    pouch.spend('tnt')
    const o = {p:V().set(x,Math.abs(y-motor.position.y) < 1 ? y : motor.position.y,z),yaw:lens.yaw,t:FUSE,other:false}
    gear.charges.push(o)
    gear.settled?.({kind:'tnt',p:o.p.toArray(),yaw:o.yaw})
    say('pin')
    battle.news = {head:'TNT nổ sau '+FUSE+' giây',line:breaks?.near(x,z) || tanks?.near(x,z,4.6) ? 'Chạy xa ra!' : 'Chạy xa ra! TNT chỉ phá được vật có dấu vàng',time:2.4}
  }
  // The little trench (cover.js).
  function trench() {
    if (player.down || gear.away || !covers) return
    if (pouch.now.cover < 1) return refuse('Hết khiên dựng','Tìm trong thùng đồ')
    if (!able()) return refuse('Đứng trên mặt đất mới dựng được khiên')
    const spot = covers.spot(motor.position,lens.yaw)
    if (!spot) return refuse('Không đủ chỗ để dựng khiên')
    pouch.spend('cover')
    const c = covers.add(spot,gear.id?.() ?? 0)
    gear.settled?.({kind:'cover',p:[c.x,c.y,c.z],yaw:c.yaw,id:c.id})
    say('door')
    if (!gear.shown) { gear.shown = true; battle.news = {head:'Khiên đã dựng',line:'Bấm C ngồi sau khiên để tránh đạn, đứng lên để bắn qua',time:3} }
  }
  // Set down by a teammate, at his machine.
  function settledBy({kind, p, yaw, id}, by) {
    if (kind === 'tnt') gear.charges.push({p:V().fromArray(p),yaw,t:FUSE,other:true})
    else covers?.add({id,x:p[0],y:p[1],z:p[2],yaw},by)
  }
  function burn(dt) {
    gear.fuse = null
    for (const o of [...gear.charges]) {
      const was = o.t
      o.t -= dt
      const every = o.t > 2.5 ? 1 : o.t > 1 ? .5 : .2
      if (Math.floor(was/every) !== Math.floor(o.t/every)) { loud('beep',o.p,46) }
      if (o.p.distanceTo(motor.position) < 30 && (gear.fuse === null || o.t < gear.fuse.t)) gear.fuse = {t:o.t,all:FUSE,close:o.p.distanceTo(motor.position) < 14}
      if (o.t > 0) continue
      gear.charges.splice(gear.charges.indexOf(o),1)
      if (!o.other) wrecks.burst(o.p.clone().setY(o.p.y+.4),BOOM,0)
    }
    const all = gear.charges.slice(-LAID)
    all.forEach((o,k) => laid_.setMatrixAt(k,m.compose(o.p,q.setFromAxisAngle(a.set(0,1,0),o.yaw),one)))
    laid_.count = all.length
    laid_.visible = all.length > 0
    if (all.length) laid_.instanceMatrix.needsUpdate = true
    q.identity()
    covers?.step(dt)
    // What stands before him that it would bring down.
    // Not in a duel, where the gate behind the other is for afterwards.
    gear.mark = battle.duel && story?.beat?.kind !== 'break' ? null : breaks?.near(motor.position.x,motor.position.z) ?? (pouch.now.tnt ? tanks?.near(motor.position.x,motor.position.z) : null) ?? null
  }
  // A grenade of this kind, or the dagger, in his hand, as another gun would
  // be; asked for again it is put away. The left button then aims it, and
  // throws it once let go; the right one calls it off.
  let told = 0
  function wield(kind, quiet = false) {
    if (player.down || gear.away || gear.aid || gear.fling >= 0 || knife.busy) return
    const blade = kind === 'knife', same = blade ? gear.weapon === 'knife' : gear.weapon === 'nade' && gear.nade === kind
    if (same) return quiet ? undefined : draw(rack.now)
    if (swim()) { battle.news = {head:'Lên bờ rồi mới dùng được',line:'',time:1.4}; return }
    if (blade && !knife.home) { say('dry'); battle.news = {head:'Dao không ở trong tay',line:knife.flying.rest ? 'Cách '+Math.round(knife.far)+' m, lại gần để nhặt' : '',time:1.6}; return }
    if (!blade && pouch.now[kind] < 1) { say('dry'); battle.news = {head:'Hết '+NAMES[kind],line:'Hạ lính hoặc tìm thùng đồ để nhặt',time:1.4}; return }
    Object.assign(gear,{weapon:blade ? 'knife' : 'nade',load:-1,held:false,wind:0,drawing:DRAW*.6,mute:true})
    if (!blade) gear.nade = kind
    arms.reload = -1
    say(blade ? 'draw' : 'tick')
    if (quiet || told > 5) return
    told++
    battle.news = blade ? {head:'Dao',line:'Chuột trái: chém · giữ rồi thả: phi · chuột phải: thôi',time:2.4}
      : {head:NAMES[kind][0].toUpperCase()+NAMES[kind].slice(1),line:'Giữ chuột trái để nhắm, thả để ném · chuột phải: thôi',time:2.4}
  }
  // Which of their keys has just gone down.
  let key = 0
  function keys(input) {
    const now = input.knife ? 5 : input.nade || 0
    if (now && now !== key) wield(now === 5 ? 'knife' : NADES[now-1])
    key = now
  }

  function hold(kind) {
    if (player.down || kind === gear.weapon) return
    if (kind === 'rifle') return draw(rack.now)
    if (kind === 'rocket' && pouch.now.rocket < 1) { say('dry'); battle.news = {head:'Chưa có tên lửa',line:'Tìm thùng đồ hoặc hạ lính để nhặt',time:1.8}; return }
    if (arms.reload >= 0 || gear.aid || gear.fling >= 0 || knife.busy) return
    Object.assign(gear,{weapon:kind,load:-1,held:false,wind:0})
    say('swap')
  }
  const knife = createKnife({ctx,motor,lens,arms,figure,foes,battle,player,say,loud,material,trace:solid,origin,away:() => gear.away,
    free:() => gear.weapon === 'knife' && !player.down && !swim() && !gear.aid && gear.drawing <= 0,
    // Thrown, his gun is up again; back in his hand if he has nothing else.
    gone:() => { draw(rack.now,true) },back:() => { if (rack.dry) wield('knife',true) }})
  // Why nothing comes of it when he presses the trigger, where it is not plain.
  let hushed = 0
  function blocked(dt, input) {
    hushed -= dt
    if (!input.trigger || gear.weapon !== 'rifle' || player.down || hushed > 0) return
    const why = swim() ? ['Đang bơi, không bắn được','Lên bờ hoặc lên thuyền'] : arms.shut ? ['Nòng súng bị vướng','Lùi lại, đứng lên hoặc nghiêng người (Q, E)'] : null
    if (!why) return
    hushed = 5
    battle.news = {head:why[0],line:why[1],time:2}
  }
  // Before the pose: what the hands are asked to do. Hands back the input
  // the rifle is to see.
  function ready(dt, input) {
    mend(dt,input)
    keys(input)
    gear.drawing = Math.max(0,gear.drawing-dt)
    if (gear.aid) input = {...input,trigger:0,sights:0}
    // Just taken up, or called off: the buttons count again once let go.
    // Each by itself: with the sights held on he can still press the trigger.
    if (gear.mute) gear.quiet = {trigger:true,sights:true}
    gear.mute = false
    const {quiet} = gear
    quiet.trigger &&= !!input.trigger
    quiet.sights &&= !!input.sights
    if (quiet.trigger || quiet.sights) input = {...input,trigger:quiet.trigger ? 0 : input.trigger,sights:quiet.sights ? 0 : input.sights}
    blocked(dt,input)
    const {nade} = gear
    if (gear.weapon === 'knife' && !knife.busy && input.sights && !rack.dry) { draw(rack.now); return input }
    input = knife.ready(dt,input)
    if (gear.weapon === 'knife') { gear.trigger = false; return {...input,trigger:0,sights:0} }
    if (gear.weapon !== 'nade') { gear.trigger = !!input.trigger; return input }
    const want = !!input.trigger && !gear.aid && !player.down && !swim() && gear.drawing <= 0
    if (gear.fling >= 0) {
      const was = gear.fling
      gear.fling += dt/FLING
      if (was < LET && gear.fling >= LET && pouch.spend(nade)) {
        const v = throwing()
        gear.flying.push(toss(from,v,nade))
        gear.told?.({kind:nade,p:from.toArray(),v:v.toArray()})
        say('toss')
      }
      if (gear.fling >= 1) { gear.fling = -1; draw(rack.now,true) }
    } else if (input.sights) {
      // The other button: not thrown after all, and the gun is up again.
      draw(rack.now)
      gear.mute = true
    } else if (want) {
      if (!gear.wind) say('pin')
      gear.wind = Math.min(1,gear.wind+dt/WIND)
      gear.held = true
    } else if (gear.held) {
      // Let go: the arm goes all the way back first, however short the press.
      if (player.down || swim()) { gear.held = false; gear.wind = 0 }
      else if ((gear.wind = Math.min(1,gear.wind+dt/WIND)) >= 1) { gear.held = false; gear.wind = 0; gear.fling = 0 }
    }
    gear.trigger = false
    return {...input,trigger:0,sights:0,run:gear.held ? 0 : input.run}
  }
  // After the rifle has made up its mind (rifle.js, hold).
  function steady(pose) {
    const busy = gear.held || gear.fling >= 0 || knife.busy
    // What is thrown is in the right hand alone, the gun on his back.
    const other = gear.weapon === 'nade' || gear.weapon === 'knife'
    if (other) { arms.ready = busy; arms.scoped = false }
    // Another gun coming up, or both hands at a wound: it is down meanwhile.
    if (gear.drawing > 0 || gear.aid) arms.ready = arms.scoped = false
    pose.ready = arms.ready
    pose.hold = gear.weapon === 'rocket' ? 'rifle' : other ? 'one' : arms.gun.hold
    if (gear.aid) pose.reload = .44+.07*Math.sin(gear.aid.t*5)
    pose.wind = gear.held ? T.MathUtils.smoothstep(gear.wind,0,1) : 0
    pose.fling = gear.fling
    knife.steady(pose)
    arms.throwing = busy && knife.slash < 0
    if (gear.weapon === 'rocket') pose.reload = gear.load
    arms.other = gear.weapon === 'rocket' ? pouch.now.rocket : gear.weapon === 'nade' ? pouch.now[gear.nade] : gear.weapon === 'knife' ? +knife.home : null
    arms.called = gear.weapon === 'nade' ? 'lựu đạn' : gear.weapon === 'knife' ? 'dao' : 'tên lửa'
    // Nothing in his hands: they hang.
    if (gear.stowed) Object.assign(pose,{hold:'one',reload:-1,ready:false})
  }

  function fire() {
    if (!pouch.spend('rocket')) return
    way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
    a.copy(motor.position).y += shoulder(arms.low)+.08
    from.set(BORE[0],BORE[1],MUZZLE+.2).applyMatrix4(figure.gun.matrixWorld)
    b.subVectors(from,a)
    const l = b.length(), hit = solid(a,b.divideScalar(l),l)
    if (hit) from.copy(a).addScaledVector(b,Math.max(0,hit.d-.1))
    way.subVectors(arms.point,from).normalize()
    gear.flying.push(launch(from,way))
    gear.told?.({kind:'rocket',p:from.toArray(),v:way.toArray()})
    // The flame behind him.
    b.set(BORE[0],BORE[1],-.75).applyMatrix4(figure.gun.matrixWorld)
    a.copy(way).multiplyScalar(-2.5)
    for (let k = 0; k < 3; k++) blaze.puff(b,a,false)
    lens.kick(.03,(Math.random()-.5)*.012)
    arms.kick = 1
    say('launch')
    gear.load = 0
  }
  // The stunning one, wherever it was thrown: the player here, and the men if
  // this machine runs them.
  function stun(p) {
    const at = p.clone()
    at.y += .45
    blaze.glare(at)
    loud('stun',at,170)
    const seen = to => { const l = to.distanceTo(at); return motor.geo.cast(to,at,.03,false) > l-.12 }
    if (!player.down) {
      const eye = c.copy(motor.position).setY(motor.position.y+headOf(arms.low))
      way.set(0,0,-1).applyQuaternion(ctx.camera.quaternion)
      const k = glare(eye.distanceTo(at),seen(eye),way.dot(b.subVectors(at,eye).normalize()))*(gear.away ? .5 : 1), s = k*FLASH.own
      if (s > .35 && s > gear.dazed.left) { Object.assign(gear.dazed,{left:s,full:s}); say('ringing',s) }
    }
    if (foes.following) return
    for (const man of foes.men) {
      if (!man.on || man.dead || man.safe) continue
      const eye = c.copy(man.march.position).setY(man.march.position.y+1.6), d = eye.distanceTo(at)
      if (d < FLASH.far) foes.daze(man,FLASH.man*glare(d,seen(eye),(-Math.sin(man.yaw)*(at.x-eye.x)-Math.cos(man.yaw)*(at.z-eye.z))/Math.max(.1,d)))
    }
  }
  function burst(o) {
    if (o.kind === 'flash') { stun(o.p); gear.poured?.({kind:o.kind,p:o.p.toArray()}); return }
    if (o.kind === 'fire' || o.kind === 'smoke') { clouds.add(o.kind,o.p); gear.poured?.({kind:o.kind,p:o.p.toArray()}); return }
    const at = o.p.clone()
    // Never under the street; on a beach and out on the water it is lower.
    at.y = Math.max(at.y+(o.kind === 'grenade' ? .25 : 0),(motor.street(at.x,at.z) === -Infinity ? -22.2 : FLOOR)+.2)
    if (o.kind === 'rocket') {
      const car = wrecks.cars.at(o.p,.35)
      // A car it strikes goes up with it.
      if (car && !car.gone) wrecks.hurt(car,1e3,1)
      if (o.n) at.addScaledVector(o.n,.25)
    }
    wrecks.burst(at,SIZE[o.kind],0)
  }

  // One a teammate threw: it flies here too, and goes off when his does.
  const pouredBy = ({kind, p}, by) => kind === 'flash' ? stun(V().fromArray(p)) : clouds.add(kind,V().fromArray(p),{mine:false,by})
  function thrownBy({kind, p, v}) {
    if (kind === 'knife') return knife.seen({p,v})
    const o = (kind === 'rocket' ? launch : toss)(V().fromArray(p),V().fromArray(v),kind)
    o.other = true
    gear.flying.push(o)
    loud(kind === 'rocket' ? 'launch' : 'toss',o.p,120)
  }
  let rest = 0
  function flight(dt) {
    rest = Math.min(rest+dt,STEP*4)
    while (rest >= STEP-1e-6) {
      rest -= STEP
      for (const o of gear.flying) {
        const was = o.bounced
        fly(o,o.kind === 'rocket' ? orMan : solid)
        if (o.bounced > was && o.v.length() > 2) loud('clink',o.p,60)
        if (o.over && !o.other) burst(o)
      }
      gear.flying = gear.flying.filter(o => !o.over)
    }
    const g = {grenade:0,fire:0,smoke:0,flash:0}
    let r = 0
    for (const o of gear.flying.slice(-FLYING)) {
      if (o.kind === 'rocket') {
        blaze.puff(o.p,a.copy(o.v).multiplyScalar(-.04),o.t > .05)
        rockets.setMatrixAt(r++,m.compose(o.p,q.setFromUnitVectors(z,a.copy(o.v).normalize()),one))
      } else {
        if (!o.rest) o.spin = (o.spin ?? 0)+dt*(o.bounced ? 9 : 14)
        thrown[o.kind].setMatrixAt(g[o.kind]++,m.compose(o.p,q.setFromAxisAngle(a.set(.8,.2,.56).normalize(),o.spin),one))
      }
    }
    for (const [o,n] of [...NADES.map(k => [thrown[k],g[k]]),[rockets,r]]) { o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true }
  }
  function aim() {
    dots.visible = ring.visible = gear.held && gear.wind > .3
    if (!dots.visible) return
    const v = throwing(), points = arc(from,v,solid,4,gear.nade).slice(2,DOTS+2), eye = ctx.camera.position
    for (const [k,p] of points.entries()) {
      dots.setMatrixAt(k,m.compose(p,q.identity(),a.setScalar(Math.max(.03,p.distanceTo(eye)*.0062))))
    }
    // Red once it would reach one of them; white when it would reach him too.
    const end = points.at(-1), near = (p, r) => Math.hypot(p.x-end.x,p.y-end.y,p.z-end.z) < r
    ring.position.copy(end).y -= .02
    ring.updateMatrixWorld()
    // Smoke does no one harm; the one that stuns reaches far.
    gear.near = gear.nade !== 'smoke' && near(motor.position,gear.nade === 'fire' ? 3.6 : gear.nade === 'flash' ? 9 : REACH-.8)
    ring.material.uniforms.hue.value.setRGB(...gear.nade === 'smoke' ? [.72,.86,1] : gear.near ? [1,1,1] : foes.men.some(o => o.on && !o.dead && near(o.march.position,gear.nade === 'flash' ? 9 : 3.6)) ? [1,.16,.08] : [1,.72,.18])
    ring.material.uniforms.beat.value = Math.sin(performance.now()*.012)
    dots.count = points.length
    dots.instanceMatrix.needsUpdate = true
  }

  // ---- what lies about ------------------------------------------------
  // A square of open pavement about `at`, `near` to `far` off.
  function square(at, near, far, tries = 12) {
    if (!ground.ready) return null
    for (let k = 0; k < tries; k++) {
      const turn = Math.random()*6.2832, r = near+(far-near)*Math.random()
      const i = Math.floor(at.x+Math.cos(turn)*r), j = Math.floor(at.z+Math.sin(turn)*r)
      if (ground.paved(i,j) && ground.paved(i+1,j) && ground.paved(i,j+1) && ground.paved(i-1,j) && ground.paved(i,j-1)
        && !loot.list.some(l => Math.hypot(l.p.x-i,l.p.z-j) < 2)) return V().set(i+.5,ground.height(i+.5,j+.5),j+.5)
    }
    return null
  }
  const last = {x:Infinity,z:Infinity}, given = new Set()
  let beat = -1, luck = 0
  const put = (holds, at, id = null, gun = null, armour = null) => { const l = loot.add('box',at,id); l.holds = {...holds}; l.gun = gun; l.armour = armour; return l }
  let laid = true
  // A beat that needs TNT never leaves him without.
  let short = 0, dry = 0
  function supply(dt = 0) {
    const p = motor.position
    // Nor a tank without a rocket.
    const armed = pouch.now.rocket > 0 || gear.flying.some(o => o.kind === 'rocket') || loot.list.some(l => l.holds.rocket && l.p.distanceTo(p) < 40)
    dry = tanks?.now && !player.down && !armed ? dry+dt : 0
    if (dry > 2.5) { const spot = square(p,3,8); if (spot) { put(BOX.rocket,spot); dry = 0; battle.news = {head:'Có thùng tên lửa gần đây',line:'',time:2.4} } }
    const lacks = story?.beat?.kind === 'break' && !tanks?.now && pouch.now.tnt < 1 && !gear.charges.length && !loot.list.some(l => l.holds.tnt && l.p.distanceTo(p) < 70)
    short = lacks ? short+dt : 0
    if (short > 3) { const spot = square(p,3,9); if (spot) { put(BOX.tnt,spot); short = 0; battle.news = {head:'Có thùng TNT gần đây',line:'',time:2.4} } }
    if (!laid && ground.ready) {
      laid = true
      const all = [...COMMON,...RARE,...[1,2,3].flatMap(n => WORN.map(kind => [kind,n]))]
      all.forEach((id,k) => { const turn = k/all.length*6.283, r = 5.5, spot = V().set(p.x+Math.cos(turn)*r,p.y,p.z+Math.sin(turn)*r), y = below(spot.x,p.y+1,spot.z); if (y !== null && Math.abs(y-p.y) < 1.2) (Array.isArray(id) ? loot.lay(...id,spot.setY(y)) : loot.leave(found(id),spot.setY(y))).kept = true })
    }
    if (story) {
      const {at} = story.now, gifts = story.chapter.beats.slice(0,Math.max(0,at+1)).filter(b => b.gift)
      gear.allowed = [...new Set([...story.chapter.knows ?? [],...gifts.map(b => b.gift.kind)])]
      if (tanks?.now && !gear.allowed.includes('rocket')) gear.allowed.push('rocket')
      gear.allowed = knownOf(gear.allowed)
      const gift = story.beat?.gift, where = gift?.on ? {x:gift.on[0],y:gift.on[2] ?? -19.2,z:gift.on[1]} : gift?.by ? story.now.places[gift.by] : p
      if (gift && at !== beat) {
        if (given.has(gift.id)) beat = at
        else if (where) {
          const spot = square(where,gift.by ? 1.6 : 3,gift.by ? 5 : 8)
          if (spot) { put(BOX[gift.kind],spot,gift.id); given.add(gift.id); beat = at }
        }
      }
    } else gear.allowed = BLASTS
    if (Math.hypot(p.x-last.x,p.z-last.z) > APART) {
      const spot = square(p,...BOXES,4)
      if (spot) {
        // Those left far behind are cleared away.
        for (let k = loot.list.length-1; k >= 0; k--) if (loot.list[k].id === 'street' && loot.list[k].p.distanceTo(p) > 150) loot.list.splice(k,1)
        const {holds,gun,armour} = parcel('street',gear.allowed)
        if (his()) put(holds,spot,'street',gun,armour)
        last.x = p.x; last.z = p.z
      }
    }
  }
  // All but out of rounds: some turn up near by, before long.
  let empty = 0
  // Not a round left in any of them: the dagger, by itself, but only once.
  let urged = false, bare = 0
  // The one in his hands alone is empty: another that is not, the long ones
  // first. And with rounds again after the dagger, the gun.
  const loaded = () => rack.slots.findIndex(s => s && s.rounds+s.left > 0)
  function urge(dt) {
    if (!rack.dry) {
      const {held} = rack, out = !!held && held.rounds+held.left < 1, free = !player.down && !gear.aid && !swim()
      if (urged && gear.weapon === 'knife') { if (!knife.busy && free) { urged = false; draw(loaded()) } return }
      urged = false
      if (!out || gear.weapon !== 'rifle' || !free) { bare = 0; return }
      if ((bare += dt) < .6) return
      bare = 0
      draw(loaded())
      battle.news = {head:'Hết đạn '+GUNS[held.id].name,line:'Đã đổi sang '+GUNS[rack.held.id].name,time:2.4}
      return
    }
    if (urged || gear.weapon !== 'rifle' || !knife.home || player.down || gear.away || gear.aid || swim() || (bare += dt) < .7) return
    urged = true
    wield('knife',true)
    battle.news = {head:'Hết đạn! Đã rút dao',line:'Chuột trái: chém · giữ rồi thả: phi, lại gần để nhặt lại',time:3.2}
  }
  function mercy(dt) {
    empty = rack.men < 1 && !loot.list.some(l => l.holds.ammo && l.p.distanceTo(motor.position) < 60) ? empty+dt : 0
    if (empty < 3) return
    const spot = square(motor.position,6,16)
    if (spot) { loot.add('ammo',spot); empty = 0; battle.news = {head:'Có hộp đạn gần đây',line:'',time:2} }
  }
  // What the enemy's own commander has on him: one of the rare guns, by the
  // player, wherever he himself was.
  function spoil(id = RARE[Math.floor(Math.random()*RARE.length)], tell = true) {
    const spot = square(motor.position,3,7) ?? motor.position
    loot.leave(found(id),spot).kept = true
    // And the best of what he wore.
    loot.lay(!armour.vest || armour.vest.level < 3 ? 'vest' : 'helmet',3,a.copy(spot).add(b.set(.9,0,.5))).kept = true
    if (tell) battle.news = {head:'Hắn đánh rơi '+GUNS[id].name,line:'Lại gần, bấm F để nhặt',time:3.4}
  }
  function open(box) {
    luck = (luck+2.4)%6.283
    const beside = turn => a.set(box.p.x+Math.cos(luck+turn)*.9,box.p.y+.05,box.p.z+Math.sin(luck+turn)*.9), has = []
    if (box.gun) { loot.leave(found(box.gun),beside(0)); has.push(GUNS[box.gun].name) }
    if (box.armour) { loot.lay(...box.armour,beside(2)); has.push(TITLES[box.armour[0]]+' cấp '+box.armour[1]) }
    battle.news = {head:'Trong thùng có '+has.join(' và '),line:'',time:2}
  }
  // In a squad each machine has its own things lying about; they are thinned so
  // that all together find about what two would (soldier/growth.js, `share`),
  // and share it out. Rounds for who is low on them, a long gun for who has
  // none, and what the story gives are never left out.
  function his() { return rack.men < LOW || Math.random() < forSquad('share',among()) }
  function dropped(man) {
    // The commander of a post has one of the rare guns on him.
    if (man.chief) return spoil(undefined,false)
    // With only a pistol to his name he finds a long gun on the first of them.
    const needs = !rack.armed && !loot.list.some(l => l.kind === 'gun' && GUNS[l.item.id].kind === 'main' && l.p.distanceTo(motor.position) < 60)
    const rare = !needs && man.high && Math.random() < MARKSMAN, kind = needs || rare ? 'gun' : leaves(Math.random(),gear.allowed)
    const p = man.march.position
    // Rounds, the more surely the fewer he has.
    if (!needs && rack.short && his() && Math.random() < roundsOf(rack.men)) loot.add('ammo',b.set(p.x-Math.cos(luck)*.6,man.high ? FLOOR+(man.home?.base ?? 0) : man.floor ?? FLOOR,p.z-Math.sin(luck)*.6))
    if (!kind || !needs && !(Math.random() < forSquad('share',among()))) return
    luck = (luck+2.4)%6.283
    a.set(p.x+Math.cos(luck)*.55,man.high ? FLOOR+(man.home?.base ?? 0) : man.floor ?? FLOOR,p.z+Math.sin(luck)*.55)
    if (needs) loot.leave(found(Math.random() < .5 ? 'rifle' : 'ak'),a).kept = true
    else if (kind === 'gun') loot.leave(found(gunOf(Math.random(),rare)),a)
    else if (kind === 'armour') loot.lay(...armourOf(Math.random()),a)
    else loot.add(kind,a)
  }
  let knows = false
  function gather(dt) {
    let more = 0
    const worn = []
    // Rounds fit every gun of his; with all full they are left lying, and so
    // is armour no better than what he has on.
    const take = (kind, n, l) => { if (WORN.includes(kind)) { if (!armour.better(l.item)) return 0; armour.wear(l.item); worn.push(l.item); return 1 } if (kind !== 'ammo') return pouch.take(kind,n); if (!rack.short) return 0; more += rack.refill(n); return n }
    const got = loot.step(dt,motor.position,player.down || gear.away ? null : take,open)
    guns()
    if (gear.wants && !(gear.fling >= 0 || knife.fling >= 0)) { gear.wants = false; if (gear.offer) pickUp(gear.offer,true); gear.offer = null }
    if (!got) return
    say('pick')
    // Rounds again: the dagger he took up for want of them goes back.
    if (more && urged) { urged = false; if (gear.weapon === 'knife' && !knife.busy) draw(rack.now) }
    const words = Object.entries(got).map(([k,n]) => WORN.includes(k) ? 'Đã mặc '+TITLES[k]+' cấp '+worn.find(w => w.kind === k).level : k === 'ammo' ? '+'+more+' viên đạn' : '+'+n+' '+NAMES[k]).join(' · ')
    battle.news = {head:words,line:got.rocket && !knows ? 'Bấm 4 để vác súng phóng, 1 để về súng' : worn.length ? 'Đỡ '+Math.round(LEVELS[worn[0].level].share*100)+'% sát thương, trúng đạn sẽ mòn dần' : '',time:got.rocket && !knows ? 3.4 : worn.length ? 2.4 : 1.2}
    if (got.rocket) knows = true
  }

  // His head clears.
  function clear(dt) {
    const {dazed} = gear
    dazed.left = Math.max(0,dazed.left-dt)
    arms.shaky = dazed.full ? dazed.left/dazed.full : 0
    armour.hit = Math.max(0,armour.hit-dt*3)
  }
  let kept = 0
  // After the pose and the rifle.
  function step(dt, out) {
    const up = gear.weapon === 'rocket'
    if (gear.weapon !== 'rifle' && !up && swim()) { gear.fling = -1; draw(rack.now,true) }
    if (up) {
      if (swim()) hold('rifle')
      else if (gear.load >= 0) {
        gear.load += dt/LOAD
        // With none left, back to the rifle.
        if (pouch.now.rocket < 1 && gear.load > .3) { gear.load = -1; hold('rifle') }
        else if (gear.load >= 1) gear.load = -1
      } else if (gear.trigger && !gear.pulled && arms.up > .82) fire()
    }
    gear.pulled = gear.trigger
    flight(dt)
    knife.step(dt)
    aim()
    supply(dt)
    burn(dt)
    mercy(dt)
    urge(dt)
    gather(dt)
    clouds.step(dt)
    clear(dt)
    figure.dress(armour.vest?.level ?? 0,armour.helmet?.level ?? 0)
    if ((kept += dt) > KEEP) { kept = 0; rack.save(); armour.save() }
    show(out)
  }
  function show(out) {
    const up = gear.weapon === 'rocket' && !gear.stowed, put = gear.weapon !== 'rifle' || !!gear.stowed, seen = figure.body.visible
    figure.gun.visible = seen && !put
    if (put || gear.aid) figure.mag.visible = false
    // On his back the long guns not in hand, the launcher only if there is room.
    const others = rack.slots.filter((s,k) => s && k < 2 && (put || k !== rack.now))
    slung.forEach((o,k) => {
      const s = others[k]
      o.visible = !!s && seen
      if (!s) return
      dressGun(o,s.id,first,plain)
      o.matrix.copy(out.back)
      if (k) o.matrix.multiply(beside)
      figure.over?.(o.matrix)
    })
    tube.visible = seen && (up || pouch.now.rocket > 0 && others.length < 2)
    round.visible = up && seen && pouch.now.rocket > 0 && (gear.load < 0 || gear.load > .55)
    tube.matrix.copy(up ? out.gun : out.back)
    if (!up) figure.over?.(tube.matrix)
    round.matrix.copy(out.gun)
    hand.visible = seen && gear.weapon === 'nade' && !gear.stowed && gear.fling < LET
    if (hand.visible) hand.geometry = inHand[gear.nade]
    if (hand.visible) hand.matrix.makeTranslation(a.copy(out.spots[out.palm]).add(out.reach))
    knife.show(out,seen && gear.weapon === 'knife' && !gear.stowed)
    const {barrels} = figure.gun.userData
    if (barrels?.visible) barrels.rotation.z += arms.spin*.55
    for (const o of [tube,round,...slung,hand]) o.matrixWorldNeedsUpdate = true
  }
  // What he has on him as a task begins, to have it again when he comes back
  // to that place.
  let had = null
  const remember = () => { had = {guns:rack.slots.map(s => s && {...s}),pouch:{...pouch.now},worn:{vest:armour.vest && {...armour.vest},helmet:armour.helmet && {...armour.helmet}}} }
  // `keep`: with all he has; `fell`: he lay on the ground; `back`: he is at the
  // start of his task again, with what he had then.
  function reset(keep = false, fell = false, back = false) {
    if (back && had) { rack.back(had.guns); pouch.back(had.pouch); armour.back(had.worn) }
    else {
      had = null
      if (!keep) pouch.empty()
      if (fell) { rack.fell(); armour.lose() }
    }
    Object.assign(gear,{weapon:'rifle',wind:0,fling:-1,load:-1,flying:[],held:false,mute:false,quiet:{trigger:false,sights:false},pulled:false,aid:null,offer:null,wants:false,drawing:0,charges:[],fuse:null,mark:null})
    laid_.visible = false
    covers?.clear()
    clouds.clear()
    knife.reset()
    Object.assign(gear.dazed,{left:0,full:0})
    arms.shaky = 0
    rack.now = rack.slots[rack.now] ? rack.now : rack.first
    arms.slot = null
    draw(rack.now,true)
    arms.other = null
    loot.clear()
    given.clear()
    beat = -1
    last.x = last.z = Infinity
    for (const o of [tube,round,...slung,hand,...Object.values(thrown),rockets,dots,ring]) o.visible = false
    // One in each of the enemy's posts.
    for (const p of crates) { const {holds,gun,armour} = parcel('post'); put({...holds,grenade:(holds.grenade ?? 0)+1,bandage:(holds.bandage ?? 0)+1},a.set(p.x,p.y ?? FLOOR,p.z),'post',...Math.random() < forSquad('share',among()) ? [gun,armour] : []) }
    // On trial every gun lies about where he starts (below).
    laid = !trial.on
    urged = false
    bare = 0
  }
  // The rest goes on once he is down: what is in the air comes down too.
  function after(dt) { clear(dt); knife.ease(); Object.assign(gear,{held:false,wind:0,fling:-1}); gear.aid = gear.offer = null; for (const o of [dots,hand,ring,tube,round,...slung]) o.visible = false; flight(dt); burn(dt); knife.step(dt); gather(dt); clouds.step(dt) }
  // Back to the very beginning: a pistol, and nothing on him.
  function strip() { rack.strip(); armour.lose() }
  // For one who comes into the middle of a chapter: a long gun, if he has none,
  // two magazines for each, and the first of vest and helmet.
  function equip() {
    if (!rack.armed) rack.take(found('rifle'))
    for (const s of rack.slots) if (s) s.left = Math.max(s.left,2*rack.sizeOf(s.id))
    for (const kind of WORN) if (!armour[kind]) armour.wear(piece(kind,1))
    draw(rack.first,true)
    rack.save()
    if (had) remember()
  }
  // What of a hit he feels through what he wears.
  const shield = (damage, how) => armour.take(damage,how)
  reset()
  knife.told = o => gear.told?.(o)
  return Object.assign(gear,{knife,strip,equip,remember,shield,plant,trench,settledBy,settled:null,wield,hold,draw,cycle,heal,read,stung,spoil,ready,steady,step,after,reset,dropped,thrownBy,pouredBy,clouds,told:null,poured:null,blame:(by, act) => act()})
}
