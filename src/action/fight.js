// The rules of the action modes, with nothing drawn or heard: waves of
// drones that hunt the player ('hunt'), one fast craft to run down before it
// gets away ('chase'), and drones to outlast without a blow struck ('dodge'). It asks the city only two things: how far
// a body gets along a line (`cast`, as the motor's own) and whether a point
// is inside the city's edges (`within`). The player's motor is never
// changed here: a zip is answered as a velocity to take (`pull`), which
// index.js gives it.
import { Vector3 } from 'three'

export const HEALTH = 100
// How far a strike reaches, and how far off the middle of the view, in radians.
export const REACH = 85, CONE = .5
// The craft has to be closer, and after each hit is shielded while it bolts.
const CLOSE = 55, SHIELD = 3
// The zip onto a target: its pace, and the longest it lasts.
const ZIP = 72, ZIP_TIME = 1.7
// How near a body has to come to be hit, on top of the target's own size.
const TOUCH = 1.9
// The slowest pass, against the target, that smashes it.
const RAM = 12
export const CHASE_TIME = 120
// The craft gets away once it has been this far off for this long.
const LOST = 260, LOST_TIME = 10
const COMBO = 6, MOST = 8
// The heights the drones keep to, over streets at -19 m.
const LOW = 6, HIGH = 170, ROOF = 105
// A shot is slow enough to see coming, and hits only what it touches. The
// glow before it, and the moment after a hit in which none can follow.
const BOLT = 32, BOLT_LIFE = 5, NEAR = 1.15, GLOW = 1.1, MERCY = .9
// 'dodge': how long a stage is to be outlasted, how near the drones have to
// be for its clock to run, and how close a miss earns points.
export const STAGE_TIME = 45
const CLOCK = 130, GRAZE = 5
// Rests of play: before the first wave, and between two.
const READY = 2.2, REST = 3

export const KINDS = {
  scout:{hp:1, size:1.5, pace:36, score:100, wait:[4,6.5], shots:1, hurt:6},
  heavy:{hp:2, size:2.3, pace:30, score:250, wait:[5,7.5], shots:2, hurt:5},
  craft:{hp:4, size:2.8, pace:27, score:500, wait:[4.5,7], shots:1, hurt:5}
}

// What a wave holds: more each time, a heavy one from the third.
export function wave(n) {
  const heavy = n < 3 ? 0 : Math.min(3,Math.floor((n-1)/2))
  return {scout:Math.min(6,2+n)-Math.min(2,heavy), heavy}
}

// The drones of a stage to outlast: one more each time, up to eight.
export function stage(n) {
  const heavy = n < 3 ? 0 : Math.min(3,Math.floor(n/3))
  return {scout:Math.min(8,2+n)-heavy, heavy}
}

const clamp = (x,a,b) => Math.min(b,Math.max(a,x))
const a = new Vector3(), b = new Vector3(), c = new Vector3(), body = new Vector3(), wish = new Vector3()
const up = new Vector3(0,1,0)

export function createFight({cast, within = () => true, rand = Math.random}) {
  const between = (x,y) => x+(y-x)*rand()
  const news = []
  const say = (type,more) => { news.push({type,...more}) }
  let ids = 0

  // `state`: 'off', 'ready' (a moment before it starts), 'play', 'won', 'lost'.
  const fight = {
    kind:null, state:'off', t:0, foes:[], bolts:[], health:HEALTH, score:0, combo:0, comboLeft:0, best:0, kills:0,
    wave:0, level:1, left:CHASE_TIME, away:0, gap:0, engaged:false, craft:null, lock:null, zip:null, pull:null, reason:null, lasted:0, grazes:0,
    get on() { return fight.state === 'ready' || fight.state === 'play' },
    start, stop, step, poll:() => news.shift(), strike, yank, reachable
  }
  let rest = 0, hurtAge = 99, safe = 0, look = 0, bank = 0

  function start(kind, level = 1) {
    Object.assign(fight,{kind,state:'ready',t:0,foes:[],bolts:[],health:HEALTH,score:0,combo:0,comboLeft:0,best:0,kills:0,
      wave:0,level,left:CHASE_TIME,away:0,gap:0,engaged:false,craft:null,lock:null,zip:null,pull:null,reason:null,lasted:0,grazes:0})
    if (kind === 'dodge') fight.left = STAGE_TIME
    news.length = 0
    rest = READY
    hurtAge = 99
    safe = look = bank = 0
    say('ready',{kind,level})
  }

  function stop() {
    Object.assign(fight,{state:'off',kind:null,foes:[],bolts:[],lock:null,zip:null,pull:null,craft:null})
    news.length = 0
  }

  function over(state, reason) {
    fight.state = state
    fight.reason = reason
    fight.lock = fight.zip = fight.pull = null
    fight.bolts.length = 0
    say(state,{reason})
  }

  // Room for a body of radius r at a point.
  function open(p, r) {
    c.copy(p).addScaledVector(up,1.5)
    return cast(p,c,r) > 1.4
  }

  // A clear spot some way round the player, ahead of the way they move.
  function spot(player, r, near, far) {
    const v = player.velocity, ahead = Math.hypot(v.x,v.z) > 6 ? Math.atan2(v.x,v.z) : between(-Math.PI,Math.PI)
    const p = new Vector3()
    for (let i = 0; i < 24; i++) {
      const angle = ahead+between(-1,1)*(.5+i*.12), d = between(near,far)
      p.set(player.position.x+Math.sin(angle)*d, clamp(player.position.y+between(4,18)+i,LOW+18,Math.max(ROOF,Math.min(HIGH,player.position.y+15))),
        player.position.z+Math.cos(angle)*d)
      if (within(p.x,p.z,30) && open(p,r)) return p
    }
    // Nowhere clear: over the player's own head, above most roofs.
    return p.set(player.position.x,Math.min(HIGH,Math.max(player.position.y+30,70)),player.position.z)
  }

  function add(kind, player, near = 60, far = 105) {
    const k = KINDS[kind]
    const foe = {id:++ids, kind, hp:k.hp+(kind === 'craft' ? Math.min(4,fight.level-1) : 0), size:k.size,
      p:spot(player,k.size,near,far), v:new Vector3(), way:new Vector3(), state:'fly', age:0, flash:0, stun:0, charge:0,
      cool:between(1.5,4), shots:0, plan:rand()*.15, stuck:0, turn:between(-Math.PI,Math.PI), side:rand() < .5 ? -1 : 1,
      far:between(22,36), high:between(4,12), rush:0, throw:null, slow:0}
    foe.max = foe.hp
    fight.foes.push(foe)
    say('spawn',{foe})
    return foe
  }

  // The way to go for a wish: straight, or the clearest of the ways round.
  function steer(foe, to, length) {
    wish.copy(to)
    const size = foe.size, reach = p => cast(foe.p,b.copy(foe.p).addScaledVector(p,length),size)
    a.copy(wish)
    let far = reach(a), found = far
    foe.way.copy(a)
    if (far >= length*.98) return
    for (const angle of [.5,-.5,1,-1,1.6,-1.6,2.4,-2.4]) {
      a.copy(wish).applyAxisAngle(up,angle*foe.side)
      far = reach(a)
      if (far > found+4) { found = far; foe.way.copy(a) }
      if (found >= length*.9) return
    }
    a.set(wish.x*.3,1,wish.z*.3).normalize()
    if (reach(a) > found+3) foe.way.copy(a)
  }

  // Moves a body by its velocity, stopped by the city. Stuck inside
  // something, as when a street arrives round it, it climbs out.
  function move(foe, dt) {
    const length = foe.v.length()*dt
    if (length < 1e-6) return false
    a.copy(foe.p).addScaledVector(foe.v,dt)
    const free = cast(foe.p,a,foe.size*.8)
    if (free >= length-1e-4) {
      foe.p.copy(a)
      foe.stuck = 0
      return false
    }
    foe.p.addScaledVector(foe.v,Math.max(0,free-.02)/length*dt)
    foe.stuck += dt
    if (foe.stuck > .6) foe.p.y += 14*dt
    foe.v.multiplyScalar(.5)
    foe.plan = 0
    return true
  }

  function chaser(foe, dt, player) {
    const k = KINDS[foe.kind], away = foe.p.distanceTo(body)
    // Left far behind, or walled in: it comes back in ahead of the player.
    if (away > 240 && player.position.y < 190 || foe.stuck > 1.2) {
      foe.stuck = 0
      foe.p.copy(spot(player,foe.size,70,110))
      foe.v.set(0,0,0)
      return
    }
    foe.turn += foe.side*dt*.35
    foe.plan -= dt
    // A place round where the player will be, never above the drones' own sky.
    a.copy(body).addScaledVector(player.velocity,.7)
    a.x += Math.sin(foe.turn)*foe.far
    a.z += Math.cos(foe.turn)*foe.far
    a.y = clamp(a.y+foe.high,LOW,player.position.y < HIGH+20 ? HIGH : ROOF)
    a.sub(foe.p)
    const d = a.length()
    let pace = Math.min(d*1.6,d > 60 ? 78 : k.pace)
    if (foe.charge) pace *= .45
    if (foe.plan <= 0) {
      foe.plan = .12+rand()*.08
      steer(foe,a.multiplyScalar(1/Math.max(d,.01)),clamp(d,6,28))
    }
    // Drones keep a little apart.
    c.copy(foe.way).multiplyScalar(pace)
    for (const other of fight.foes) {
      if (other === foe) continue
      const near = foe.p.distanceTo(other.p)
      if (near < 9) c.addScaledVector(b.copy(foe.p).sub(other.p),(9-near)*2/Math.max(near,.3))
    }
    foe.v.lerp(c,1-Math.exp(-3.4*dt))
    move(foe,dt)
  }

  const heading = new Vector3(), pick = new Vector3(), flee = new Vector3()
  function runaway(foe, dt, player) {
    const away = fight.gap = foe.p.distanceTo(body)
    if (!fight.engaged) {
      // It waits, turning on the spot, until the player is on its tail.
      foe.v.set(0,Math.sin(foe.age*2)*1.5,0)
      foe.p.addScaledVector(foe.v,dt)
      if (away < 75 || foe.age > 45) { fight.engaged = true; say('engage',{foe}) }
      else if (away > 420) foe.p.copy(spot(player,foe.size,90,130))
      return
    }
    foe.rush = Math.max(0,foe.rush-dt)
    foe.plan -= dt
    if (foe.plan <= 0) {
      foe.plan = .2
      heading.set(foe.v.x,0,foe.v.z)
      if (heading.lengthSq() < 1) heading.set(foe.p.x-body.x,0,foe.p.z-body.z)
      heading.normalize()
      flee.set(foe.p.x-body.x,0,foe.p.z-body.z).normalize()
      // A swerve now and then, so that it is no straight run.
      const veer = Math.sin(foe.age*.7+foe.turn)*.5
      let best = -1e9
      for (let i = 0; i < 12; i++) {
        pick.copy(heading).applyAxisAngle(up,i*Math.PI/6)
        const free = cast(foe.p,b.copy(foe.p).addScaledVector(pick,70),foe.size)
        const inside = within(foe.p.x+pick.x*80,foe.p.z+pick.z*80,20)
        const value = free/70*2.2+pick.dot(heading)*.9+pick.dot(flee)*(away < 60 ? .8 : .6)+Math.sin(i*Math.PI/6)*veer*.4-(inside ? 0 : 4)
        if (value > best) { best = value; foe.way.copy(pick) }
      }
    }
    // Its height sways between the lower roofs and the street.
    const high = 34+20*Math.sin(foe.age*.45+foe.turn)
    const pace = clamp(KINDS.craft.pace+(fight.level-1)*2+(55-away)*.18,11,39+(fight.level-1)*1.5)+(foe.rush > 0 ? 20 : 0)
    c.copy(foe.way).multiplyScalar(pace)
    c.y = clamp((high-foe.p.y)*.9,-16,16)
    foe.v.lerp(c,1-Math.exp(-3*dt))
    if (move(foe,dt) && foe.stuck > .3) foe.v.y = 14
    if (foe.stuck > 1.5) { foe.stuck = 0; foe.p.copy(spot(player,foe.size,60,90)) }
  }

  // It glows for a moment before it fires, then once for each of its shots.
  function shoot(foe, dt, player) {
    const k = KINDS[foe.kind]
    if (foe.charge) {
      foe.charge += dt
      if (foe.charge < GLOW+foe.shots*.28) return
      // Aimed short of where the player is going, some more than others, and
      // wilder the faster they move: a turn, or speed alone, is a dodge.
      const d = foe.p.distanceTo(body)
      a.copy(body).addScaledVector(player.velocity,d/BOLT*between(.3,.85)).sub(foe.p).normalize()
      const wild = .025+Math.min(60,player.velocity.length())*.0022
      a.x += between(-wild,wild); a.y += between(-wild,wild); a.z += between(-wild,wild)
      const v = a.normalize().clone().multiplyScalar(BOLT)
      fight.bolts.push({p:foe.p.clone().addScaledVector(a,foe.size+.5),v,age:0,hurt:k.hurt,near:1e9})
      say('shot',{at:foe.p})
      if (++foe.shots >= k.shots) {
        foe.charge = foe.shots = 0
        foe.cool = between(...k.wait)/(1+Math.min(.5,(fight.wave+fight.level)*.05))/(fight.kind === 'dodge' ? 1.35 : 1)
      }
      return
    }
    foe.cool -= dt
    if (foe.cool > 0) return
    foe.cool = .3
    if (foe.kind === 'craft' && !fight.engaged) return
    // Only so many take aim at once.
    const most = fight.kind === 'dodge' ? Math.min(4,1+Math.ceil(fight.wave/2)) : fight.wave < 4 ? 1 : 2
    if (fight.foes.filter(f => f.charge).length >= most) return
    const d = foe.p.distanceTo(body)
    if (d < 95 && d > 7 && sees(foe)) { foe.charge = dt; foe.shots = 0; say('aim',{foe}) }
  }

  function sees(foe) {
    const d = foe.p.distanceTo(body)
    return cast(body,foe.p,.15) >= d-foe.size-.3
  }

  // Whether a line can be thrown onto this one now.
  function reachable(foe) {
    return foe.state === 'fly' && !(foe.kind === 'craft' && foe.slow > 0) &&
      foe.p.distanceTo(body) <= (foe.kind === 'craft' ? CLOSE : REACH) && sees(foe)
  }

  // The nearest to the middle of the view, in reach and in sight.
  function find(view) {
    let best = null, least = 1e9
    for (const foe of fight.foes) {
      if (foe.state !== 'fly' || foe.kind === 'craft' && foe.slow > 0) continue
      const d = foe.p.distanceTo(body)
      if (d > (foe.kind === 'craft' ? CLOSE : REACH)) continue
      const angle = a.copy(foe.p).sub(view.eye).normalize().angleTo(view.dir)
      // What is near is easier to pick.
      if (angle > CONE+(d < 25 ? .25 : 0)) continue
      const value = angle+d*.004-(foe === fight.lock ? .08 : 0)
      if (value < least && sees(foe)) { least = value; best = foe }
    }
    return best
  }

  // A line onto the target, or the one given, and the player after it. Says
  // whether it caught.
  function strike(chosen) {
    if (fight.state !== 'play' || fight.zip || fight.kind === 'dodge') return false
    const foe = chosen ?? fight.lock
    if (!foe) return say('miss'), false
    fight.zip = {foe,age:0,held:0}
    foe.state = 'held'
    foe.charge = 0
    say('web',{foe,zip:true})
    return true
  }

  // A line that pulls the target in and slings it on, at another drone if
  // there is one that way, else where the view looks. What is too heavy to
  // sling is hurt and shaken.
  function yank(view) {
    if (fight.state !== 'play' || fight.zip || fight.kind === 'dodge') return false
    const foe = fight.lock
    if (!foe) return say('miss'), false
    say('web',{foe,zip:false})
    if (foe.kind !== 'scout') {
      foe.stun = 1.1
      hit(foe,1)
      return true
    }
    let aim = view.dir.clone(), least = .8
    for (const other of fight.foes) {
      if (other === foe || other.state !== 'fly') continue
      a.copy(other.p).sub(body)
      if (a.length() > 100) continue
      const angle = a.normalize().angleTo(view.dir)
      if (angle < least) { least = angle; aim = a.clone() }
    }
    foe.state = 'pulled'
    foe.charge = 0
    foe.throw = aim
    foe.age = 0
    fight.lock = null
    return true
  }

  function hit(foe, power, how = 'zip') {
    foe.hp -= power
    foe.flash = 1
    if (foe.hp > 0) {
      foe.state = 'fly'
      foe.rush = SHIELD-.6
      foe.cool = Math.max(foe.cool,1.2)
      foe.charge = 0
      foe.slow = foe.kind === 'craft' ? SHIELD : .9
      if (fight.lock === foe) fight.lock = null
      fight.combo = Math.min(99,fight.combo+1)
      fight.comboLeft = COMBO
      fight.best = Math.max(fight.best,fight.combo)
      say('hit',{foe,at:foe.p.clone(),how})
      if (foe.kind === 'craft') guards(foe)
      return
    }
    foe.state = 'gone'
    fight.kills++
    fight.combo++
    fight.comboLeft = COMBO
    fight.best = Math.max(fight.best,fight.combo)
    const points = KINDS[foe.kind].score*Math.min(MOST,fight.combo)*(how === 'throw' ? 1.5 : 1)
    fight.score += points
    if (fight.lock === foe) fight.lock = null
    say('smash',{foe,at:foe.p.clone(),v:foe.v.clone(),points,combo:fight.combo,how})
  }

  // Half beaten, the craft calls two drones once.
  function guards(foe) {
    if (foe.called || foe.hp > foe.max/2) return
    foe.called = true
    bank = 2
    say('guards')
  }

  function hurt(amount, from) {
    if (safe > 0) return
    fight.health = Math.max(0,fight.health-amount)
    hurtAge = 0
    safe = MERCY
    if (fight.kind === 'dodge') fight.combo = 0
    say('hurt',{amount,from:from.clone()})
    if (!fight.health) over('lost','health')
  }

  // One tick. `player`: position (the feet), velocity and `aloft`, whether
  // it flies free; `view`: where the eye is and looks, {eye, dir}.
  function step(dt, player, view) {
    fight.pull = null
    if (!fight.on) {
      for (const foe of fight.foes) { foe.age += dt; foe.flash = Math.max(0,foe.flash-dt*4) }
      return
    }
    body.copy(player.position)
    body.y += 1
    fight.t += dt
    hurtAge += dt
    safe = Math.max(0,safe-dt)
    if (fight.kind !== 'dodge' && fight.comboLeft > 0 && (fight.comboLeft -= dt) <= 0) fight.combo = 0
    if (hurtAge > 5 && fight.health < HEALTH) fight.health = Math.min(HEALTH,fight.health+9*dt)

    if (fight.state === 'ready') {
      if ((rest -= dt) > 0) return
      fight.state = 'play'
      if (fight.kind === 'chase') fight.craft = add('craft',player,75,110)
      else next(player)
    } else if (fight.kind === 'dodge') {
      if (fight.foes.length) outlast(dt)
      else if ((rest -= dt) <= 0) next(player)
    } else if (fight.kind === 'hunt' && !fight.foes.length) {
      if (rest <= 0) {
        rest = REST
        fight.health = Math.min(HEALTH,fight.health+30)
        fight.score += fight.wave*100
        say('clear',{wave:fight.wave})
      } else if ((rest -= dt) <= 0) next(player)
    }
    while (bank > 0) { bank--; add('scout',player,40,70) }

    for (const foe of fight.foes) {
      foe.age += dt
      foe.flash = Math.max(0,foe.flash-dt*4)
      foe.slow = Math.max(0,foe.slow-dt)
      if (foe.state === 'gone' || foe.state === 'held') continue
      if (foe.state === 'pulled') pulled(foe,dt)
      else if (foe.state === 'thrown') thrown(foe,dt)
      else {
        if (foe.stun > 0) { foe.stun -= dt; foe.v.multiplyScalar(Math.exp(-4*dt)); move(foe,dt); continue }
        if (foe.kind === 'craft') runaway(foe,dt,player)
        else chaser(foe,dt,player)
        shoot(foe,dt,player)
        // Flown into at speed, it breaks without a line.
        if (fight.kind !== 'dodge' && !fight.zip && foe.slow <= 0 && foe.p.distanceTo(body) < foe.size+TOUCH &&
            a.copy(player.velocity).sub(foe.v).length() > RAM && player.velocity.length() > RAM) {
          safe = Math.max(safe,.4)
          hit(foe,1,'ram')
        }
      }
    }
    zipping(dt,player)

    for (const bolt of fight.bolts) {
      bolt.age += dt
      const length = bolt.v.length()*dt
      a.copy(bolt.p).addScaledVector(bolt.v,dt)
      const free = cast(bolt.p,a,.1)
      if (free < length-1e-4) {
        // A miss blows up on whatever it meets. It hurts no one.
        bolt.age = 99
        bolt.p.addScaledVector(bolt.v,free/length*dt)
        say('boom',{at:bolt.p.clone(),normal:facing(bolt.p,bolt.v),size:3})
        continue
      }
      // The nearest the shot came to the body on its way this tick.
      const along = clamp(c.copy(body).sub(bolt.p).dot(bolt.v)/bolt.v.lengthSq(),0,dt)
      const d = c.copy(bolt.p).addScaledVector(bolt.v,along).distanceTo(body)
      bolt.p.copy(a)
      if (d < NEAR) {
        bolt.age = 99
        hurt(bolt.hurt,bolt.p)
        if (!fight.on) return
      } else if (bolt.age >= BOLT_LIFE) say('boom',{at:bolt.p.clone(),normal:null,size:2.2})
      else if (fight.kind === 'dodge' && !bolt.counted) {
        // Past, and close: a graze.
        if (d > bolt.near && bolt.near < GRAZE && safe <= 0) {
          bolt.counted = true
          fight.grazes++
          fight.combo++
          fight.best = Math.max(fight.best,fight.combo)
          fight.score += 50*Math.min(MOST,fight.combo)
          say('graze',{at:bolt.p.clone()})
        }
        bolt.near = Math.min(bolt.near,d)
      }
    }
    fight.bolts = fight.bolts.filter(bolt => bolt.age < BOLT_LIFE)
    fight.foes = fight.foes.filter(foe => foe.state !== 'gone')

    if (fight.kind === 'chase') {
      if (!fight.foes.includes(fight.craft)) {
        fight.score += Math.round(fight.left)*20
        return over('won')
      }
      if (fight.engaged) {
        fight.left = Math.max(0,fight.left-dt)
        fight.away = fight.gap > LOST ? fight.away+dt/LOST_TIME : Math.max(0,fight.away-dt/LOST_TIME*2)
        if (fight.away >= 1) return over('lost','away')
        if (!fight.left) return over('lost','time')
      }
    }

    if ((look -= dt) <= 0) {
      look = .08
      if (!fight.zip && fight.kind !== 'dodge') {
        const seen = find(view)
        if (seen && seen !== fight.lock) say('lock',{foe:seen})
        fight.lock = seen
      }
    }
  }

  // Which way the surface a shot met faces: the plane through where three
  // lines beside its own meet it, or back the way it came where they do not.
  const u = new Vector3(), w = new Vector3(), from = new Vector3(), to = new Vector3()
  function facing(at, v) {
    const way = v.clone().normalize()
    u.set(Math.abs(way.y) > .9 ? 1 : 0,Math.abs(way.y) > .9 ? 0 : 1,0).cross(way).normalize()
    w.crossVectors(way,u)
    const met = []
    for (const [x,y] of [[.25,.15],[-.25,.15],[0,-.3]]) {
      from.copy(at).addScaledVector(way,-1).addScaledVector(u,x).addScaledVector(w,y)
      to.copy(from).addScaledVector(way,3)
      const d = cast(from,to,.02)
      if (d > 2.98 || d < .01) return way.negate()
      met.push(from.clone().addScaledVector(way,d))
    }
    const normal = met[1].sub(met[0]).cross(met[2].sub(met[0])).normalize()
    if (normal.lengthSq() < .5) return way.negate()
    return normal.dot(way) > 0 ? normal.negate() : normal
  }

  // A tick of a stage to outlast. Its clock runs only with the drones near,
  // so a high roof is no place to sit it out.
  function outlast(dt) {
    fight.engaged = fight.foes.some(foe => foe.p.distanceTo(body) < CLOCK)
    if (!fight.engaged) return
    fight.left -= dt
    fight.lasted += dt
    fight.score += 10*fight.wave*dt
    if (fight.left > 0) return
    fight.left = 0
    fight.score += fight.wave*250
    fight.health = Math.min(HEALTH,fight.health+50)
    // The drones are spent: they fall apart where they are.
    for (const foe of fight.foes) {
      foe.state = 'gone'
      say('spent',{foe,at:foe.p.clone(),v:foe.v.clone()})
    }
    fight.bolts.length = 0
    rest = REST
    say('clear',{wave:fight.wave})
  }

  function next(player) {
    rest = 0
    fight.wave++
    const {scout,heavy} = (fight.kind === 'dodge' ? stage : wave)(fight.wave)
    if (fight.kind === 'dodge') fight.left = STAGE_TIME
    for (let i = 0; i < scout; i++) add('scout',player)
    for (let i = 0; i < heavy; i++) add('heavy',player)
    say('wave',{wave:fight.wave,count:scout+heavy})
  }

  function zipping(dt, player) {
    const zip = fight.zip
    if (!zip) return
    const {foe} = zip
    zip.age += dt
    // The craft drags on, slower for the line on it; a drone hangs still.
    foe.v.multiplyScalar(Math.exp(-(foe.kind === 'craft' ? 1.2 : 6)*dt))
    move(foe,dt)
    a.copy(foe.p).sub(body)
    const d = a.length()
    if (d < foe.size+TOUCH+.4) {
      a.multiplyScalar(1/Math.max(d,.01))
      fight.zip = null
      safe = .7
      // Off the wreck and up, ready for the next one.
      const pull = new Vector3(a.x*24,19,a.z*24)
      hit(foe,1,'zip')
      fight.pull = pull
      return
    }
    zip.held = player.aloft ? 0 : zip.held+dt
    if (zip.age > ZIP_TIME || zip.held > .35 || d > REACH*1.6) {
      fight.zip = null
      foe.state = 'fly'
      say('snap',{foe})
      return
    }
    safe = Math.max(safe,.1)
    // The line takes a moment to reach it.
    if (zip.age > .09) fight.pull = a.multiplyScalar(Math.max(ZIP,player.velocity.length()*.98)/d).clone()
  }

  function pulled(foe, dt) {
    a.copy(body).addScaledVector(foe.throw,3)
    a.y += 2.6
    a.sub(foe.p)
    const d = a.length()
    if (d < 3.5 || foe.age > .5) {
      foe.state = 'thrown'
      foe.age = 0
      foe.v.copy(foe.throw).multiplyScalar(95)
      say('throw',{foe})
      return
    }
    foe.v.copy(a).multiplyScalar(Math.min(1/dt,150/d))
    foe.p.addScaledVector(foe.v,dt)
  }

  function thrown(foe, dt) {
    foe.v.y -= 9*dt
    for (const other of fight.foes) {
      if (other === foe || other.state === 'gone' || other.state === 'held') continue
      if (other.p.distanceTo(foe.p) > other.size+foe.size+1.6) continue
      hit(other,1,'throw')
      return hit(foe,9,'throw')
    }
    const length = foe.v.length()*dt
    a.copy(foe.p).addScaledVector(foe.v,dt)
    const free = cast(foe.p,a,.6)
    if (free < length-1e-4) {
      foe.p.addScaledVector(foe.v,free/length*dt)
      say('boom',{at:foe.p.clone(),normal:facing(foe.p,foe.v),size:3.6})
      return hit(foe,9,'throw')
    }
    foe.p.copy(a)
    if (foe.age > 1.5) hit(foe,9,'throw')
  }

  return fight
}
