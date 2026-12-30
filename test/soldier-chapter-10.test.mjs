import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {BOMBS,BREAKS,CAMP,CELLS,GUARDS,HILLS,LEVEL,LIFT,SOLIDS,STANDS,TOWER,UP,WEST,WORKS,tower} from '../src/soldier/story/eiffel.js'
import {ENDINGS,ENOUGH,MOST,ending,ten} from '../src/soldier/story/ten.js'
import {fallen,floorAt,manned,onward,due,reached} from '../src/soldier/story/climb.js'
import {HURT,PARTS,GUARDED,partsOf,wear} from '../src/soldier/story/boss.js'
import {createDirector,spoken} from '../src/soldier/story/director.js'
import {afresh,endings,evidence,recall,remember,run,running} from '../src/soldier/story/saga.js'
import {createMarch} from '../src/soldier/march.js'
import {newArms} from '../src/soldier/rifle.js'
import {solids} from '../src/soldier/posts.js'
import {createCamps} from '../src/soldier/camps.js'
import {createPatrols} from '../src/soldier/patrol.js'
import {eiffel} from '../src/island/sights/eiffel.js'
import {createGround} from '../src/soldier/ground.js'
import {geometry} from '../src/game/motion/geometry.js'
import {body} from '../src/game/motion/body.js'

const built = eiffel({plain:true}).solids, put = solids([...WORKS,CAMP]).filter(s => s.y < -10), all = solids([...WORKS,CAMP])
const door = b => ({x:b.x,z:b.z,y:b.y+b.h/2,w:b.w,d:b.d,h:b.h,yaw:b.yaw,tag:'break'})
const land = extra => {
  const geo = geometry({shapes:[...built,...put,...extra]},new Vector3()), ground = createGround(geo,body(geo,null),HILLS)
  return (x, z) => { ground.reset(); for (let n = 0; n < 400; n++) ground.step(new Vector3(x,0,z)); return ground }
}
const long = (way, x, z) => { let l = 0; for (let k = 0; k < way.length; k += 2) { l += Math.hypot(way[k]-x,way[k+1]-z); x = way[k]; z = way[k+1] } return l }

test('what stands about the tower is clear of its own walls', () => {
  const geo = geometry({shapes:built},new Vector3())
  for (const s of put) assert.equal(geo.query(s.x-.3,s.z-.3,s.x+.3,s.z+.3,[],-19,-17).length,0,'in the way: '+[s.x-TOWER.x,s.z-TOWER.z])
})
test('there are two ways in to the camp, one of them for TNT to open', () => {
  assert.equal(ten.breaks,BREAKS)
  const from = tower(86,24), to = tower(62,31), [gate] = BREAKS
  const shut = land([door(gate)])(TOWER.x+70,TOWER.z+12), way = shut.route(from[0],from[1],to[0],to[1],16000)
  assert.ok(way,'by the front, with the gate still shut')
  const free = land([])(TOWER.x+70,TOWER.z+12), near = free.route(from[0],from[1],to[0],to[1],16000)
  assert.ok(near)
  assert.ok(long(way,...from)-long(near,...from) > 15,'and shorter through the gate')
  // Where the way goes through the row.
  const at = (way, u, all = [...from.slice(0,2),...way]) => { for (let k = 2; k < all.length; k += 2) if ((all[k-2]-u)*(all[k]-u) <= 0) return all[k-1]+(all[k+1]-all[k-1])*(u-all[k-2])/(all[k]-all[k-2] || 1) }
  assert.ok(Math.abs(at(near,gate.x)-gate.z) < 2.2,'by the side: '+(at(near,gate.x)-TOWER.z))
  assert.ok(Math.abs(at(way,gate.x)-TOWER.z) < 8.5,'by the front: '+(at(way,gate.x)-TOWER.z))
  // The front shut as well, there is no third way close by.
  const none = land([door(gate),{x:TOWER.x+80,z:TOWER.z,y:-18,w:1,d:17,h:3,yaw:0}])(TOWER.x+70,TOWER.z+12), about = none.route(from[0],from[1],to[0],to[1],3000)
  assert.ok(!about || long(about,...from) > 90)
})
test('from the avenue to the camp cover is never far, by either way', () => {
  const low = put.filter(s => s.h > .8 && s.h < 3)
  const near = (u, v) => Math.min(...low.map(s => Math.hypot(Math.max(0,Math.abs(s.x-TOWER.x-u)-s.w/2),Math.max(0,Math.abs(s.z-TOWER.z-v)-s.d/2))))
  for (let u = 252; u > 20; u -= 2) assert.ok(near(u,0) < 8.5,`none near ${u}, 0: ${near(u,0)}`)
  for (let u = 78; u > 40; u -= 2) assert.ok(near(u,28.5) < 8.5,`none near ${u}, 28: ${near(u,28.5)}`)
})
const crewOf = list => ({list,up:() => list,off:(x, z) => Math.min(...list.map(c => Math.hypot(x-c.position.x,z-c.position.z))),nearest(x, z) { return list.reduce((a,b) => Math.hypot(a.position.x-x,a.position.z-z) <= Math.hypot(b.position.x-x,b.position.z-z) ? a : b) }})
test('the camp\'s extra guards, put up from far off, stand on no one and in nothing; once it is taken no one is awake', () => {
  const geo = geometry({shapes:[...built,...put]},new Vector3()), feet = body(geo,null), men = [], at = new Vector3(TOWER.x+88,-19.2,TOWER.z)
  const foes = {men,following:false,get hunters() { return 0 },dismiss(m) { m.on = false },
    enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,aware:0,march:{position:new Vector3(x,-19.2+(more.high ?? 0),z)},...more}; men.push(m); return m }}
  const crew = crewOf([{position:at},{position:at.clone()}])
  // Nothing of the ground is known as yet, as when he comes from afar.
  const camps = createCamps({shapes:[],scene:{add() {}},u:{night:{value:0},sun:{value:new Vector3(0,1,0)}}},{motor:{geo,feet,position:at},foes,crew,sites:[CAMP],on() {},ground:{known:() => false,open:() => false,settle:() => null}})
  for (let t = 0; t < 6; t += .05) camps.step(.05,false)
  assert.ok(men.length > 6,'more than are planned: '+men.length)
  for (const m of men) {
    const p = m.march.position
    for (const o of men) assert.ok(o === m || Math.hypot(o.march.position.x-p.x,o.march.position.z-p.z) > 1,'two on one spot')
    if (!m.high) assert.ok(!geo.query(p.x-.4,p.z-.4,p.x+.4,p.z+.4,[],-19,-17.5).some(s => geo.overlap(s,p.x,p.z,.35)),'in a wall')
  }
  men[0].stung = true
  camps.step(.05,false)
  assert.ok(camps.engaged)
  Object.assign(camps.list[0],{owner:'mine',team:-1})
  camps.step(.05,false)
  assert.ok(!camps.engaged)
})
test('a patrol finds its way where a canal or a house lies in line with the goal', () => {
  // Only the goal itself can be walked to; what is in line with it is water.
  const men = [], goal = {x:0,y:0,z:-80}, position = new Vector3(0,0,0), wet = (x, z) => Math.abs(x) < 12 && z > -70 && z < -8
  const ground = {ready:true,open:(x, z) => !wet(x,z),height:() => 0,settle:(x, z) => wet(x,z) ? null : [Math.floor(x),Math.floor(z)],route:(a, b, x, z) => wet(x,z) ? null : [30,-10,30,-70,x,z]}
  const foes = {men,hunters:0,gate:() => ({x:-40,z:20}),dismiss() {},enlist({x,z}, skill, more) { const m = {name:men.length,on:true,dead:false,seen:false,yaw:0,wait:0,way:null,march:{position:new Vector3(x,0,z)},...more}; men.push(m); return m }}
  const p = createPatrols({foes,ground,motor:{position,velocity:new Vector3()},crew:crewOf([{shots:0,position,velocity:new Vector3()}]),battle:{state:'calm'},say() {}})
  for (let t = 0; t < 3; t += .1) p.step(.1,{at:0},{kind:'go',patrol:1},goal)
  assert.equal(p.teams.length,1)
  assert.ok(p.teams[0].ends[0][0] > 20,'round by the side')
})

// ---- up the tower ---------------------------------------------------------
const world = () => ({shapes:[...built,...all,...SOLIDS],movers:null,edges:[]})
test('one can walk from the grass to the lift, and by the stairs outside to the second platform', () => {
  const m = createMarch(world(),newArms()), p = m.position
  const go = (start, points) => {
    m.reset(new Vector3(TOWER.x+start[0],start[2],TOWER.z+start[1]),0)
    let t = 0
    for (const [u,v] of points) {
      let n = 0
      for (; n < 60*8; n++) {
        const dx = TOWER.x+u-p.x, dz = TOWER.z+v-p.z
        if (Math.hypot(dx,dz) < .35) break
        m.step(t += 1/60,1/60,{y:1,run:true},Math.atan2(-dx,-dz),0)
      }
      assert.ok(n < 480,`stuck on the way to ${u}, ${v} at ${(p.x-TOWER.x).toFixed(1)}, ${(p.z-TOWER.z).toFixed(1)}, ${p.y.toFixed(1)}`)
    }
    return p.y
  }
  const zig = (a, b, from, flights, first = 0) => Array.from({length:flights},(_,k) => { const s = (k%2 ? -1 : 1)*from, u = (k+first)%2 ? b-1.3 : a+1.3; return [[u,s*7.2],[u,-s*7.2]] }).flat()
  const near = (y, want) => assert.ok(Math.abs(y-want) < .1,y+' is not '+want)
  near(go([18.7,10,-19.1],[...zig(14.4,20,1,3,1),[12,-7.2]]),LEVEL.a)
  near(go([12,-7.2,LEVEL.a],[[-6,-6],[-12.6,1],[-13,7.2],...zig(-20.5,-14.9,1,3),[-12.6,-7.2]]),LEVEL.b)
  near(go([-12.6,-7.2,LEVEL.b],[[-6.5,-10.6],[0,-8],[7.6,-7],[13,-7.2],...zig(14.4,20,-1,3),[23,7.2]]),LEVEL.one)
  near(go([23,7.2,LEVEL.one],[[22.6,-6],[22.6,-15.4],[25.3,-15.4],[25.3,-4.4],[29,-4.4],[29,0]]),LEVEL.roof)
  near(go([-22.6,17,LEVEL.one],[[-25.3,16],[-25.3,4.4],[-28,4.4],[-30.7,7.6],...zig(-32.2,-26.6,1,WEST.flights),[-23,7.2]]),LEVEL.two)
})
test('the floors are known one at a time, by where he is; all he needs there can be walked to', () => {
  const geo = geometry(world(),new Vector3()), ground = createGround(geo,body(geo,null),HILLS)
  const on = (u, v, y) => { const p = new Vector3(TOWER.x+u,y,TOWER.z+v); for (let n = 0; n < 500; n++) ground.step(p); return p }
  const reach = (p, [x,z]) => ground.route(p.x,p.z,x,z,30000)
  let p = on(0,0,LEVEL.a+.1)
  assert.equal(ground.storey,LEVEL.a)
  assert.ok(Math.abs(ground.height(p.x,p.z)-LEVEL.a) < .1)
  assert.ok(!ground.open(Math.floor(TOWER.x+30),Math.floor(TOWER.z)),'over the edge there is nothing')
  p = on(23,7,LEVEL.one)
  for (const c of CELLS) assert.ok(reach(p,c),'to where she is held')
  p = on(22,0,LEVEL.two)
  for (const [x,z] of [BOMBS[0].at,BOMBS[0].sheet,BOMBS[1].at,BOMBS[1].sheet,STANDS.first,STANDS.last,STANDS.away,UP]) assert.ok(reach(p,[x,z]),'to '+[x-TOWER.x,z-TOWER.z])
  // On his way up it is still the floor below that counts; on the street, the street.
  on(16,0,LEVEL.a+9)
  assert.equal(ground.storey,LEVEL.a)
  on(60,0,LEVEL.street)
  assert.equal(ground.storey,null)
})
test('the guards of each stage stand on their floor, clear of what is there', () => {
  const geo = geometry(world(),new Vector3()), feet = body(geo,null), high = {...LEVEL,balcony:WEST.balcony}
  for (const [id,spec] of Object.entries(GUARDS)) {
    assert.ok(manned(spec,1) === spec.least && manned(spec,4) === spec.men.length && spec.least < spec.men.length)
    for (const [u,v,floor] of spec.men) {
      const x = TOWER.x+u, z = TOWER.z+v, y = high[floor]
      assert.ok(Math.abs((feet.below(x,y+.3,z,.6)?.y ?? -99)-y) < .1,id+': no floor under '+[u,v])
      assert.ok(!geo.query(x-.4,z-.4,x+.4,z+.4,[],y+.25,y+1.7).some(s => geo.overlap(s,x,z,.35)),id+': in something at '+[u,v])
    }
  }
})
test('the arrow goes from stairs to stairs, by the lift or by the stairs outside', () => {
  const at = (u, v, y) => ({x:TOWER.x+u,y,z:TOWER.z+v}), up = LEVEL.two
  assert.ok(Math.abs(onward(at(60,0,LEVEL.street),LEVEL.a).x-(TOWER.x+18.7)) < .01)
  assert.equal(onward(at(0,0,LEVEL.a),LEVEL.a),null)
  assert.equal(onward(at(18,0,-10),LEVEL.b).y,LEVEL.a)
  assert.ok(onward(at(23,7,LEVEL.one),up,'lift').x > TOWER.x && onward(at(23,7,LEVEL.one),up,'stairs').x < TOWER.x)
  assert.ok(onward(at(29,0,90),up,'lift').y === up && onward(at(-30,10,96.2),up,'stairs').y === up)
  assert.equal(floorAt(LIFT.high),LEVEL.two)
  assert.ok(fallen(4) === 0 && fallen(11) > .3 && fallen(24) === 1)
})

// ---- the story ------------------------------------------------------------
// One run through it with nothing but the director: what is played, and what
// is on record at the end.
function play(facts, {rolls = 0, votes = {}, solve = true} = {}) {
  const story = createDirector(ten,{pick:b => ({x:b.on?.[0] ?? 0,y:b.on?.[2] ?? 0,z:b.on?.[1] ?? 0}),fight() {},won:() => true,boss:() => 1,cleared:() => true,held:() => true,taken:() => 1,spot:() => ({position:[0,0,0]}),
    progress:() => ({beaten:1,share:1}),saga:() => facts,run:of => of ?? {seed:5,rolls:{lawn:rolls,cell:rolls,way:rolls,bomb:rolls}},failed() {},quiet:() => true},() => 0)
  const seen = []
  for (let n = 0; n < 4000 && !story.now.done; n++) {
    const {beat,now} = story, place = story.place
    if (now.at >= 0 && seen.at(-1) !== now.at) seen.push(now.at)
    if (now.line) now.line.left = 0
    if (beat?.kind === 'choose') story.vote(0,votes[beat.id])
    if (beat?.kind === 'solve') { if (solve) story.act(0,story.hint()); else now.riddle.misses = 9 }
    story.step(.5,[{id:0,x:place?.x ?? 0,y:place?.y ?? 0,z:place?.z ?? 0,down:false}])
  }
  assert.ok(story.now.done,'stuck at '+story.now.at+' '+story.beat?.kind)
  return {facts:story.now.facts,beats:seen.map(k => ten.beats[k])}
}
test('the four endings follow from the proof, the transmitter, Khôi and what is sent out', () => {
  const rows = [], {truth,heroes,witness,silence} = Object.fromEntries(Object.keys(ENDINGS).map(k => [k,k]))
  for (const proof of [undefined,0,3,ENOUGH,8]) for (const solve of [true,false]) for (const engineer of ['radio','power',undefined]) for (const colonel of ['spare','arrest','kill']) for (const air of ['all','hide']) {
    const {facts} = play({proof,engineer},{solve,votes:{colonel,air}}), far = (proof ?? 0) >= ENOUGH && (solve || engineer === 'radio')
    // Arrested he tells all of it: nothing is asked of the page then, it is read.
    const want = far ? air === 'all' || colonel === 'arrest' ? truth : heroes : colonel === 'kill' ? silence : witness
    assert.equal(facts.air,colonel === 'arrest' ? 'all' : air)
    assert.equal(facts.end,want,JSON.stringify({proof,solve,engineer,colonel,air}))
    // Those who come set out before the last words are said.
    assert.equal(due({...facts,end:undefined}),want)
    assert.equal(facts.reach,far ? 'far' : 'near')
    rows.push(facts.end)
  }
  assert.equal(new Set(rows).size,4)
  assert.deepEqual(Object.values(ENDINGS).map(e => e.n),[1,2,3,4])
})
test('whatever was settled before, each way through is whole and of the length it should be', () => {
  const pick = {lam:['alive','dead',undefined],brother:['friend','bound','dead',undefined],khoi:['hurt','free',undefined],deal:['real','fake','refused',undefined],ally:['brother','boatmen','folk','alone',undefined],arms:['sunk','loose',undefined],proof:[undefined,0,1,2,3,4,5,6,7,8],order:['got','lost',undefined],engineer:['power','radio','dead',undefined],fallen:['tin','ha',undefined],folk:['saved','lost',undefined]}
  for (let n = 0; n < 180; n++) {
    const facts = Object.fromEntries(Object.entries(pick).map(([k,l],i) => [k,l[(n*(i+3)+(n >> i))%l.length]])), {beats} = play(facts,{rolls:n%2,votes:{colonel:['spare','arrest','kill'][n%3],air:['all','hide'][n%2]},solve:n%5 > 0})
    const count = f => beats.filter(f).length, doing = count(b => b.kind !== 'talk')
    assert.ok(doing >= 13 && doing <= 17,doing+' beats of doing: '+beats.map(b => b.kind))
    assert.equal(count(b => b.kind === 'solve'),1)
    assert.equal(count(b => b.kind === 'choose'),n%3 === 1 ? 1 : 2)
    assert.equal(count(b => b.kind === 'post'),1)
    assert.equal(count(b => b.kind === 'hold'),0)
    assert.equal(count(b => b.kind === 'use'),1,'she is freed once')
    assert.equal(count(b => b.stage),3)
    assert.equal(count(b => b.kind === 'boss'),facts.khoi === 'hurt' ? 2 : 3)
    assert.ok(count(b => b.limit) >= 3)
    assert.ok(beats[0].kind === 'talk' && (facts.proof >= ENOUGH ? /ai cãi được nữa/ : /Phải có người ra lệnh đứng ra nói/).test(beats[0].lines.at(-1)[1]) && !/\d/.test(beats[0].lines.map(l => l[1]).join()))
  }
})
test('Khôi: guarded hardly a round tells; hurt he stands less and never climbs', () => {
  assert.equal(wear(100,36),64)
  assert.equal(wear(100,36,true),100-36*GUARDED)
  assert.equal(wear(100,900),0)
  assert.deepEqual(partsOf('hurt'),[1,3])
  assert.deepEqual(partsOf(null),[1,2,3])
  assert.ok(HURT < 1 && PARTS.length === 3)
})
const rowOf = (f, name) => ending(f).rows.find(r => r.name === name)?.text ?? ''
test('the last card names the ending, who comes home, who does not, and what it hung on', () => {
  const f = {end:'heroes',proof:5,signal:'strong',lam:'alive',brother:'dead',family:'saved',colonel:'kill',book:'lost'}, card = ending(f)
  assert.match(card.title,/^Kết cục 2\/4: /)
  assert.match(rowOf(f,'Về nhà'),/^Lâm, gia đình/)
  assert.match(rowOf(f,'Không về nữa'),/^Em trai Vy, hai ông bà già ở khu phố trống, Khôi\.$/)
  assert.equal(rowOf(f,'Vì sao'),'Bằng chứng 5/8, cần 5: hụt ở chương 1, 4. Sóng mạnh.')
  assert.equal(card.rows.at(-1).well,true)
  assert.deepEqual(ending({...f,proof:ENOUGH-1}).rows.at(-1).well,false)
  assert.equal(rowOf({end:'silence'},'Không về nữa'),'Lâm.')
  // Whoever paid for what was done elsewhere is on it too.
  for (const [facts,who] of [[{family:'saved'},/hai ông bà già/],[{boatmen:'saved'},/bà cụ bán cháo/],[{khoi:'free'},/bác tài/]]) {
    assert.match(rowOf({end:'silence',...facts},'Không về nữa'),who)
    assert.doesNotMatch(rowOf({end:'silence'},'Không về nữa'),who)
  }
  assert.equal(ending({}),null)
  assert.ok(ten.ending === ending)
  // Each riddle lost is in it, by its chapter; and those it cost.
  const gone = f => rowOf({end:'witness',...f},'Không về nữa'), why = f => rowOf({end:'witness',...f},'Vì sao')
  for (const [facts,n] of [[{book:'lost'},4],[{bombs:'lost'},5],[{safe:'shut'},6],[{tape:'lost'},7],[{grid:'dark'},8],[{order:'lost'},9]]) assert.match(why(facts),new RegExp('hụt ở chương '+n+'\\.'))
  assert.match(gone({barge:'lost'}),/sáu người trên sà lan/)
  assert.match(gone({bombs:'lost',engineer:'power'}),/bác ghi sổ ngoài đảo, kỹ sư Hà/)
  assert.match(gone({fallen:'tin',engineer:'dead'}),/anh kỹ sư điện/)
  assert.match(gone({fallen:'nguyet',engineer:'dead',held:'ha'}),/cô kỹ sư sóng/)
  assert.match(gone({folk:'lost',bus:'stay'}),/ba người trên xe buýt/)
  assert.match(gone({folk:'lost',bus:'on'}),/bảy người/)
  // Never both at home and not.
  const all = {end:'truth',brother:'friend',family:'saved',barge:'saved',boatmen:'saved',bombs:'clear',engineer:'radio',folk:'saved',lam:'alive',proof:8,signal:'strong'}
  assert.equal(rowOf(all,'Không về nữa'),'Anh bạn của em trai Vy, hai ông bà già ở khu phố trống, bà cụ bán cháo.','what the good ones cost')
  assert.ok(ending(all).rows.every(r => r.text.length < 260))
})
// What there is to be had, and what is left to one who gets riddles wrong.
test('the card after a chapter counts the evidence, says how much is wanted, and stops at all there is', () => {
  for (const [proof,n] of [[undefined,0],[null,0],[0,0],[3,3],[ENOUGH,ENOUGH],[MOST,MOST],[MOST+3,MOST]]) {
    const e = evidence({proof})
    assert.equal(e.won,e.lost)
    assert.equal(e.well,n >= ENOUGH)
    assert.ok(e.won.startsWith(`Có ${n}.`) && e.won.includes(String(ENOUGH)),e.won)
    assert.equal(e.sign,e.well ? '✓' : '·')
  }
  assert.equal(evidence(undefined).well,false)
})
test('three riddles lost can be made up for; who chooses people each time may lose one, or give the ledger away', () => {
  const riddles = ['book','bombs','safe','grid','order'], had = (lost, more) => riddles.length-lost+more
  // The officer's case is always there; the lorry's papers and Vy's tape by choice.
  assert.equal(had(0,3),MOST)
  assert.ok(had(3,3) >= ENOUGH && had(1,1) >= ENOUGH && had(0,1)-1 >= ENOUGH,'three lost; one by him who saves everyone')
  assert.ok(had(2,1) < ENOUGH && had(4,3) < ENOUGH,'and it is not to be had for nothing')
})
const WISH = {colonel:'arrest',air:'all'}
test('the orders of chapter 9: fewer wires, or a wave more and time for it; a mast that breaks is one no one mends', () => {
  const bomb = (order, rolls) => play({order},{rolls,votes:WISH}).beats.find(b => b.kind === 'solve')
  for (const rolls of [0,1]) {
    const [plain,got,lost] = [undefined,'got','lost'].map(o => bomb(o,rolls))
    assert.deepEqual([got.level-plain.level,lost.level-plain.level],[-1,0])
    assert.deepEqual([plain,got,lost].map(b => b.force.waves),[1,1,2])
    assert.ok(lost.limit[0] > plain.limit[0] && [plain,got,lost].every(b => b.stake && b.force.size === 3))
  }
  const said = (facts, solve) => play(facts,{solve,votes:WISH}).beats.flatMap(b => b.lines ?? []).map(l => l.join(': ')).join('\n')
  for (const [fallen,held,name] of [['ha','lam','Hà'],['nguyet','ha','Cô ấy']]) {
    assert.ok(said({fallen,held,engineer:'dead'},false).includes('Cắt: '+name+' giữ cầu dao ở trạm bắc'))
    assert.equal(play({fallen,held,engineer:'dead',proof:8},{solve:false,votes:WISH}).facts.signal,'weak')
    assert.ok(!said({fallen,held,engineer:'dead'},true).includes('trạm bắc'))
  }
})
test('told to the end it can all be begun anew, and the endings seen are remembered', () => {
  const kept = new Map(), was = globalThis.localStorage
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k => kept.get(k) ?? null,setItem:(k, v) => kept.set(k,v),removeItem:k => kept.delete(k)}})
  try {
    remember(9,{proof:6}); run(10,{seed:4,rolls:{}})
    ending({end:'truth'}); ending({end:'silence'}); ending({end:'truth'})
    assert.deepEqual(endings(),['truth','silence'])
    afresh()
    assert.deepEqual(recall(9),{})
    assert.equal(running(10),null)
    assert.deepEqual(endings(),['truth','silence'])
  } finally { Object.defineProperty(globalThis,'localStorage',{configurable:true,value:was}) }
})

test('men shot from below do not end a stage: one of the squad has to be up there', () => {
  const at = {x:TOWER.x+20,y:LEVEL.two,z:TOWER.z}, on = (u, y) => ({position:new Vector3(TOWER.x+u,y,TOWER.z)})
  assert.ok(!reached([on(29,LEVEL.roof),on(20,LEVEL.one)],at))
  assert.ok(reached([on(20,LEVEL.one),on(-10,LEVEL.two)],at))
  assert.ok(!reached([on(20,LEVEL.two)],null))
})
