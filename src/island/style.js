// How a building is painted, from its family, its data and its id: wall
// and trim colours, the kind of surface, the window rhythm the facade
// shader draws (the same lit rooms as the rest of the city), cornice,
// parapet, setbacks and what stands on the roof. Rules only: nothing here
// knows any one building.
import {WALKUP,PREWAR,SETBACK,MODERN,SUPERTALL,LOFT,CIVIC,HOUSING,SMALL} from './classify.js'
import {skin} from './facade/curtain.js'
import {saigon} from './city.js'
import {painted,tube} from './saigon/house.js'
import {SHED} from './scale.js'

// Window types of the facade shader: atlas row, bay width, storey height,
// aperture across and up, and the wall's surface kind.
export const openings = {
  home:   [0,2.87,3.21,.49,.614,'brick'],
  mill:   [1,4.38,4.02,.71,.615,'brick'],
  deco:   [2,2.83,3.65,.57,.673,'stone'],
  glass:  [3,2.33,3.94,.954,.853,'zinc'],
  office: [4,4.36,3.89,.91,.588,'stone'],
  suite:  [5,3.62,3.38,.672,.663,'sand']
}

// Walls by family, in Manhattan's own materials: red and brown brick,
// brownstone, buff brick, limestone and grey metal panel.
const walls = {
  [WALKUP]: [0x8c4a3a,0x9a5442,0x7c4034,0x6e4438,0xa3624a,0x7f5644,0xbfa88a,0xa9684e,0x6f5a50,0xa8875f,0x64392f,0xcdbb9c,0x5f5c58,0x927a60,0x9f5c48,0x7a6354,0xb89c70,0x6a6a66],
  [PREWAR]: [0xa98a6a,0xb79a78,0xa68d74,0xc9b08a,0xa27a60,0x958678,0xae6f54,0xb99f80,0x86503e,0xb8a07c,0xddd2bc,0xb5977a,0x85705f,0xb0a189,0xc0a27e,0x9c624a,0x786257,0xb09a74,0x8f5f4c],
  [SETBACK]: [0xc2b094,0xb5a284,0xbcab8e,0x9a6a56,0xc4ad88,0xa8937a,0xb09a7e,0xdcd2be,0x928b82,0xa4705a,0xab8e74],
  // The old city's exchange district (world/uptown/plan.js).
  [MODERN]: [0x5f6b72,0x85888c,0x8a7d74,0x4b5157,0xa69c90,0x5c7176,0x6a7680,0xb0ada5],
  [SUPERTALL]: [0x5c7176,0x6a7680,0x85888c,0x5f6b72],
  [LOFT]: [0x8c4a3a,0x6b463c,0x8a5240,0xa58a6c,0x8a7d72,0xa2694c,0x67594f,0xa5957c,0xc0ab88,0x7c6d5e,0xd0c2a6,0x5c5048],
  [CIVIC]: [0xc9b99c,0xbfae92,0xb5a588,0x86756a,0x9c6450,0xc2b190,0xa87058,0xb3a084],
  [HOUSING]: [0x8f5444,0x8c4a3a,0x9a5442,0xa48768,0x80483a,0xb3a48e,0x7b7068,0xb08e70],
  [SMALL]: [0x86807a,0x736a64,0x8f8780]
}
// Common brick for the lot-line walls: the walk-ups' own reds.
const commons = [0x8c4a3a,0x9a5442,0x7c4034,0x6e4438,0x64392f,0x9f5c48]
const roofs = [0x5e5c5a,0x55565a,0x8a8782,0x4c4d50,0xa3a099,0x6a6763]
// Transmitted colour and silvering for curtain walls.
const coats = [[1.36,.917,.979,.087],[.67,1.229,1.364,.139],[.665,1.363,1.071,.082],[.819,.878,1.191,-.096],
  [1.371,1.084,.755,.117],[.697,1.139,1.217,-.096],[1.24,.858,1.283,.067]]

// The glass coat, moved off the blue and green coats two times in three
// onto the rose and amber ones.
const warmCoat = (c,id) => {
  const k = Math.floor(c*coats.length)
  return k === 0 || k === 4 || k === 6 || (id >>> 9)%3 === 0 ? coats[k] : coats[(id >>> 11)%2 ? 0 : 4]
}

export const dye = (color,gain=1) => [
  Math.min(1,(color >> 16)*gain/255),
  Math.min(1,((color >> 8) & 255)*gain/255),
  Math.min(1,(color & 255)*gain/255)
]

// A small deterministic generator from a 32-bit seed.
export function random(seed) {
  let s = seed | 0
  return () => {
    s = (s+0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15),s | 1)
    t ^= t+Math.imul(t ^ (t >>> 7),t | 61)
    return ((t ^ (t >>> 14)) >>> 0)/4294967296
  }
}

// b: {id,height,floors,year,family,cls,area,real}; band: index of the island
// band (0 the Financial District ... 7 the far north). height is as built
// (scale.js), real the data's own height (height when not given): what a
// building is (a house or an apartment house, a setback tower, a spire) is
// read from its real height, so the island's mix of kinds stays the city's
// however tall it is built; what it is built of, from the built one.
export function style(b,band=4) {
  const rnd = random(b.id)
  const real = b.real ?? b.height
  const f = b.family, year = b.year
  let type = 'home'
  if (f === LOFT) type = year && year < 1935 ? 'mill' : rnd() < .5 ? 'mill' : 'office'
  else if (f === SETBACK) type = 'deco'
  else if (f === MODERN) {
    type = year && year < 1982 ? (rnd() < .6 ? 'office' : 'glass') : rnd() < .8 ? 'glass' : 'office'
    // As in the old city, glass is the exception: of the towers that
    // would be glass, most apartment towers are brick and sand and many
    // offices stone and metal panel.
    const use = (b.cls || ' ')[0], roll = (b.id >>> 7)%10
    if (type === 'glass') {
      if (use === 'D' || use === 'R' || use === 'C' || use === 'H') type = roll < 4 ? 'office' : roll < 6 ? 'suite' : type
      else if (roll < 4) type = 'office'
    }
  }
  else if (f === SUPERTALL) type = 'glass'
  else if (f === CIVIC) type = rnd() < .6 ? 'suite' : 'deco'
  else if (f === PREWAR) {
    // The tax class tells hotels and offices from apartment houses.
    const use = (b.cls || ' ')[0], pick = rnd()
    type = use === 'H' ? 'deco' : use === 'O' ? (real > 31 || pick < .3 ? 'deco' : 'mill') :
      real > 31 ? (pick < .5 ? 'suite' : 'deco') : pick < .75 ? 'home' : 'suite'
  }
  else if (f === HOUSING) type = 'home'
  const [atlas,pitch,storey,xFill,yFill,kind] = openings[type]
  // Modern apartment towers in the walk-ups' and housing's own brick.
  // A shed or kiosk built up to a house's height (scale.js, SHED) is drawn as
  // a walk-up, in its brick with its windows, not as a blank painted block.
  const grown = f === SMALL && b.height > SHED
  const list = f === MODERN && type === 'suite' ? walls[HOUSING] : grown ? walls[WALKUP] : walls[f]
  // Neighbourhood leans: warmer brick downtown and in the Village, paler
  // stone along the park and in Midtown.
  let pick = Math.floor(rnd()*list.length)
  if ((band === 2 || band === 1) && f === PREWAR && rnd() < .5) pick = Math.floor(rnd()*3)+7
  const color = list[pick]
  const shade = .84+.3*rnd()
  // Storeys from the data when they are plausible, else from the window
  // type: as tall as they are in the city, however tall the building is
  // built, so one built lower has fewer of them and none is squashed.
  let floor = b.floors > 1 ? real/b.floors : storey
  if (!(floor > 2.6 && floor < 6)) floor = storey*(.94+.12*rnd())
  // A storey over 4.6 m is a floor or two the data does not count, not a
  // lofty one: the type's own storey is kept (its jitter from the id,
  // leaving the rest of the building's draws).
  else if (floor >= 4.6) floor = storey*(.94+.12*random(b.id ^ 0x5eed)())
  const glassy = type === 'glass' || type === 'office'
  // Fronts in another material than the window type's own: limestone and
  // brownstone among the brick houses, brick among the stone hotels.
  const cut = rnd()
  const face = f === SMALL ? (grown ? 'brick' : 'paint') : type === 'home' && f === PREWAR && cut < .3 ? 'stone' :
    type === 'home' && cut < .12 ? 'sand' : type === 'suite' && cut < .4 ? 'brick' :
    type === 'deco' && cut < .3 ? 'brick' : kind
  // Curtain walls in a dozen skins (facade/curtain.js).
  const sk = skin(type,b.id)
  // Lot-line walls are common brick, whatever the front is made of: the
  // house's own brick, or a builder's red, brown or soot-dark one.
  const brick = face === 'brick' ? dye(color,shade) : dye(commons[b.id%commons.length],shade)
  const st = {
    type,atlas:sk?.atlas ?? atlas,floor,skin:sk,party:f === SMALL && !grown ? null : {color:brick,kind:'brick'},windows:f !== SMALL || grown,
    pitch:pitch*(.9+.2*rnd()),
    xFill:Math.min(.956,xFill*(1+.04*(rnd()-.5))),
    yFill:yFill*(1+.05*(rnd()-.5)),
    kind:face,wall:sk?.spandrel != null ? dye(sk.spandrel) : dye(color,shade),
    trim:dye(glassy ? 0x8c9298 : color,glassy ? 1 : 1.14),
    roof:dye(roofs[b.id%6]),roofKind:glassy && rnd() < .4 ? 'zinc' : 'tar',
    coat:glassy ? warmCoat(rnd(),b.id) : [1,1,1,0],
    key:[b.id%17,b.id%31],seed:b.id%2371,
    cornice:(f === PREWAR || f === SETBACK || f === CIVIC || (f === WALKUP || grown) && b.height > 9 || f === LOFT && year && year < 1930) && rnd() < .92,
    parapet:!glassy && (f !== SMALL || grown),
    penthouse:(f === MODERN || f === SUPERTALL || f === HOUSING) && b.area > 300,
    setback:(f === SETBACK && real > 85 || f === SUPERTALL || f === MODERN && real > 170 && rnd() < .35),
    spire:(f === SETBACK && real > 160 && rnd() < .6) || f === SUPERTALL && rnd() < .5,
    // How much taller or lower it is built than it stands (for the facades'
    // choices).
    lift:real > 0 ? b.height/real : 1,
    rnd
  }
  if (sk) Object.assign(st,{pitch:sk.pitch,xFill:sk.xFill,yFill:sk.yFill})
  return saigon && (tube(b) || f === SMALL) ? painted(st,b,rnd) : st
}
