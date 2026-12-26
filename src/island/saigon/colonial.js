// The old centre's sights: Bến Thành market, the cathedral, the post
// office, the city hall and the opera house. Each is laid on its own
// outline and modelled from how it is known: gate, towers, roofs, clock.
import {Site,paint} from './site.js'

const tile = paint(0xb4553c,'ceramic'), dark = paint(0x3b3040,'glass',-.25), lit = paint(0xffd08a,'light',-.8)
const cream = paint(0xf3e2b4,'paint'), white = paint(0xf6f0e2,'paint'), ochre = paint(0xf0bb55,'paint'), brick = paint(0xb9614a,'brick')
const slate = paint(0x6f6673,'zinc'), green = paint(0x4d7a5e,'wood'), stone = paint(0xd9cbb6,'stone')

// Its south gate, under the clock tower, looks over the square.
function market() {
  const s = new Site(-692,-93,[.52,.855]), sign = paint(0xffe9b0,'light',-.6)
  // A hall 88 m wide and 126 deep: low walls, tiled roofs in three tiers.
  s.mass(0,0,88,122,0,6.4,cream,{top:tile})
  s.roof(0,0,91,125,6.4,10.6,66,100,tile)
  s.mass(0,0,64,98,10.6,12.6,cream,{top:tile})
  s.roof(0,0,68,102,12.6,17.4,8,60,tile)
  for (const side of [1,3]) s.arches(24,side === 1 ? 44 : -44,.2,0,118,3.4,4.8,dark,side)
  for (const side of [0,2]) for (const u of [-26,26]) s.arches(7,u,.2,side ? -61 : 61,34,3.4,4.8,dark,side)
  // Awnings and stalls down both long sides.
  const cloth = [0xd9483b,0x2f7f9e,0xe9b23c,0x4f8f58,0xe7e0d0]
  s.D.push(...s.at(0,0,0),s.yaw)
  for (const a of [-1,1]) for (let k = 0; k < 24; k++) s.D.box(a*45.6,3.9,-58+k*5,3.2,.16,4.4,{color:cloth[(k*3+(a > 0 ? 1 : 0))%5],kind:'cloth'})
  s.D.pop()
  // The four gates; the south one carries the clock tower.
  s.mass(0,60,22,10,0,11.5,cream); s.arch(0,.1,65,6.4,8,dark); for (const u of [-7.6,7.6]) s.arch(u,.1,65,3.2,5,dark)
  s.trim(0,9.4,65.2,17,1.5,.3,sign)
  s.trim(0,11.5,60,23.4,.6,11.4,white)
  s.mass(0,60,9,9,11.5,21,cream); s.trim(0,20.4,60,10.2,.7,10.2,white)
  for (const side of [0,1,2,3]) { const a = side*Math.PI/2; s.clock(Math.sin(a)*4.5,16.4,60+Math.cos(a)*4.5,2.3,side) }
  s.roof(0,60,11.4,11.4,21,25.5,1,1,tile,{step:1.5}); s.drum(0,60,.16,25.5,30,{color:0xe6d9b8,kind:'iron'})
  s.mass(0,-61,20,6,0,10,cream); s.arch(0,.1,-64,5.6,7.4,dark,2)
  for (const a of [-1,1]) { s.mass(a*45,0,5,18,0,10,cream); s.arch(a*47.5,.1,0,5.6,7.4,dark,a > 0 ? 1 : 3) }
  return s.done()
}

// Red brick, twin towers to 40 m with zinc spires to 60 m.
function cathedral() {
  const s = new Site(-582,-891,[.72,.694]), zinc = paint(0x8c93a5,'zinc')
  s.mass(0,-6,16,76,0,17,brick,{top:tile}); s.roof(0,-6,17,77,17,24,.4,76,tile)
  for (const a of [-1,1]) {
    s.mass(a*11.5,-4,7.4,66,0,9.5,brick,{top:tile})
    s.arches(12,a*15.2,2,-4,62,2.2,5.4,lit,a > 0 ? 1 : 3)
    s.arches(12,a*8,11,-4,62,1.8,4.6,lit,a > 0 ? 1 : 3)
    for (let k = 0; k < 13; k++) s.trim(a*15.4,0,-35+k*5.17,.8,9.9,1,stone)
  }
  s.mass(0,-22,36,11,0,16.5,brick,{top:tile}); s.roof(0,-22,37,12,16.5,22.5,36,.4,tile)
  // The apse, rounded.
  s.mass(0,-46,13,6,0,14,brick,{top:tile}); s.mass(0,-50,8,4,0,14,brick,{top:tile})
  // The front: three doors, the rose window, the gallery between the towers.
  s.mass(0,33.5,12,5,0,24,brick,{top:tile}); s.roof(0,33.5,12,5,24,29,.4,5,tile)
  s.arch(0,.1,36,4.4,8,dark); s.trim(0,9.4,36.1,12,.7,.4,stone); s.trim(0,18,36.1,12,.7,.4,stone)
  s.D.rod(s.at(0,13.8,35.9),s.at(0,13.8,36.2),3.1,{color:0xd9cbb6,kind:'stone'},24)
  s.D.rod(s.at(0,13.8,36.1),s.at(0,13.8,36.35),2.4,{color:0xffbb72,kind:'light',glow:-.7},24)
  s.clock(0,21.5,36,1.3)
  for (const a of [-1,1]) {
    const u = a*10.2
    s.mass(u,33,9,9,0,40,brick)
    s.arch(u,.1,37.5,3,6.5,dark)
    for (const y of [9.4,18,28.5,39.4]) s.trim(u,y,33,9.7,.7,9.7,stone)
    for (const side of [0,1,2,3]) {
      const t = side*Math.PI/2, du = Math.sin(t)*4.5, dv = Math.cos(t)*4.5
      s.arches(2,u+du,30,33+dv,7,2.1,7.6,dark,side); s.arches(2,u+du,20,33+dv,6,1.5,6,dark,side)
    }
    s.roof(u,33,9,9,40,57,.5,.5,zinc,{step:2}); s.drum(u,33,.14,57,60.5,{color:0xf1ead8,kind:'iron'})
    s.trim(u,58.8,33,1.5,.22,.22,white)
  }
  // The square before it: Our Lady on her plinth.
  s.mass(0,62,3.4,3.4,0,3,stone); s.drum(0,62,.7,3,7.4,{color:0xf7f3ea,kind:'stone'},{top:.4})
  s.D.sphere(...s.at(0,7.8,62),.42,.5,.42,{color:0xf7f3ea,kind:'stone'})
  return s.done()
}

// Ochre walls, green shutters, a great arch and clock at the middle and
// the long iron vault behind.
function post() {
  const s = new Site(-486,-898,[-.683,.73])
  s.mass(0,0,68,14,0,14.5,ochre,{top:tile}); s.roof(0,0,70,16,14.5,19,60,1,tile)
  for (const y of [7.1,13.9]) s.trim(0,y,7.1,69,.6,.6,white)
  for (const a of [-1,1]) {
    s.arches(6,a*21,1,7,25,2.6,5,dark); s.arches(6,a*21,8.5,7,25,2.2,4.4,green)
    for (let k = 0; k < 7; k++) s.trim(a*21-12.5+k*4.17,0,7.15,.6,14,.4,white)
    s.mass(a*32,1,7,17,0,16.5,ochre,{top:tile}); s.roof(a*32,1,7.8,17.8,16.5,20,.6,10,tile)
    s.arch(a*32,1,9.5,3,5.2,dark); s.arch(a*32,8.6,9.5,2.6,5,green); s.trim(a*32,15.8,1,7.8,.7,17.8,white)
  }
  s.mass(0,1,17,18,0,18.5,ochre,{top:tile}); s.trim(0,17.8,1,18,.8,19,white)
  s.arch(0,.1,10,9.5,13.4,white); s.arch(0,.1,10.05,8.3,12.6,lit)
  s.mass(0,8,8,3,18.5,22.5,ochre); s.clock(0,20.4,9.5,1.6); s.roof(0,8,9,4,22.5,24.5,6,.4,white,{step:1.2})
  s.drum(0,8,.1,24.5,31,{color:0xe9e2d2,kind:'iron'}); s.trim(1.5,28.8,8,3,1.9,.06,paint(0xda2a22,'cloth'))
  // The hall: a barrel roof 60 m deep.
  s.mass(0,-31,30,46,0,9.5,ochre,{top:slate})
  s.roof(0,-31,31,47,9.5,13.6,23,47,slate); s.roof(0,-31,23,47,13.6,16.2,12,47,slate); s.roof(0,-31,12,47,16.2,17,1,47,slate)
  for (const side of [1,3]) s.arches(10,side === 1 ? 15 : -15,1.4,-31,44,2.4,6,dark,side)
  return s.done()
}

// Cream and white under red tiles, the bell tower over the walking street.
function hall() {
  const s = new Site(-377,-545,[.77,.638])
  const front = 7
  s.mass(0,0,130,16,0,14,cream,{top:tile}); s.roof(0,0,132,18,14,19.5,122,1,tile)
  s.trim(0,6.8,8.1,131,.6,.6,white); s.trim(0,13.4,8.1,131,.8,.8,white)
  for (const a of [-1,1]) {
    s.arches(11,a*36,.8,8,50,2.8,5,dark); s.arches(11,a*36,8,8,50,2.3,4.6,lit)
    for (let k = 0; k < 12; k++) s.trim(a*36-25+k*4.55,0,8.15,.6,13.6,.5,white)
    s.mass(a*63,1,13,20,0,17,cream,{top:tile}); s.roof(a*63,1,14,21,17,24,5,8,tile)
    s.arches(3,a*63,.8,11,11,2.6,5,dark); s.arches(3,a*63,8.6,11,11,2.3,5,lit); s.trim(a*63,16.3,1,14,.8,21,white)
  }
  // The middle: a pediment, then the tower with its clock and belfry.
  s.mass(0,1,26,20,0,18,cream,{top:tile}); s.trim(0,17.2,1,27.4,.9,21.4,white)
  s.arches(3,0,.4,11,22,4.6,7,dark); s.arches(3,0,9,11,22,3.6,7,lit)
  for (const u of [-11.4,-3.8,3.8,11.4]) s.drum(u,11.7,.55,0,17.2,{color:0xf6f0e2,kind:'paint'})
  s.roof(0,1,26,20,18,24,8,8,tile)
  s.mass(0,1,8,8,18,31,white); s.trim(0,26.2,1,9,.7,9,cream); s.trim(0,30.5,1,9.4,.8,9.4,cream)
  for (const side of [0,1,2,3]) { const a = side*Math.PI/2; s.clock(Math.sin(a)*4,28.6,1+Math.cos(a)*4,1.4,side); s.arch(Math.sin(a)*4,20.4,1+Math.cos(a)*4,2.6,5,dark,side) }
  s.roof(0,1,8.8,8.8,31,37,1.4,1.4,tile,{step:1.5}); s.drum(0,1,.12,37,45,{color:0xe9e2d2,kind:'iron'})
  s.trim(1.9,42.2,1,3.6,2.4,.06,paint(0xda2a22,'cloth'))
  // The wings behind.
  for (const a of [-1,1]) { s.mass(a*50,-24,16,32,0,13,cream,{top:tile}); s.roof(a*50,-24,17,33,13,17.5,1,24,tile) }
  return s.done()
}

// The great shell arch over its steps.
function opera() {
  const s = new Site(-123,-551,[-.68,.733]), rose = paint(0xe9cdb0,'paint')
  s.mass(0,-6,32,48,0,17,rose,{top:slate}); s.roof(0,-6,33,49,17,24,3,40,slate)
  for (const side of [1,3]) { const u = side === 1 ? 16 : -16; s.arches(9,u,1.2,-6,46,2.7,6,dark,side); s.arches(9,u,9,-6,46,2.3,5.4,lit,side); s.trim(u,7.9,-6,.6,.7,48,white); s.trim(u,16.3,-6,.8,.8,48.6,white) }
  s.mass(0,-34,24,8,0,21,rose,{top:slate})
  // The front: steps, the arch cut deep, two figures and the wreath.
  for (let k = 0; k < 4; k++) s.mass(0,26-k*.9,22,3,k*.5,(k+1)*.5,stone,{far:false})
  s.mass(0,21,30,7,0,19,white,{top:slate})
  s.arch(0,1.6,24.5,17,17.2,cream); s.arch(0,1.6,24.6,14.6,15.8,paint(0xc98f6c,'paint')); s.arch(0,1.6,24.7,12.4,14.4,lit)
  s.arches(3,0,1.6,24.8,12,3,6.6,dark); s.trim(0,8.7,24.9,13,.6,.5,white)
  for (const u of [-6.2,-2.1,2.1,6.2]) s.drum(u,24.95,.42,1.6,8.7,{color:0xf6f0e2,kind:'paint'})
  s.trim(0,18.4,21,31.4,.9,8.4,cream); s.roof(0,22,16,4,19.3,23,4,1,white,{step:1.2})
  for (const u of [-13,13]) { s.mass(u,22,3.4,3.4,19.3,22.5,cream); s.D.sphere(...s.at(u,23.4,22),1,1.2,1,{color:0xf6f0e2,kind:'stone'}) }
  return s.done()
}

export const sights = [
  {id:'benthanh',name:'Chợ Bến Thành',at:[-692,-93],bins:[3],build:market},
  {id:'ducba',name:'Nhà thờ Đức Bà',at:[-582,-891],bins:[4],build:cathedral},
  {id:'buudien',name:'Bưu điện Trung tâm',at:[-486,-898],bins:[5],build:post},
  {id:'ubnd',name:'Ủy ban Nhân dân Thành phố',at:[-377,-545],bins:[6],build:hall},
  {id:'nhahat',name:'Nhà hát Thành phố',at:[-123,-551],bins:[7],build:opera}
]
