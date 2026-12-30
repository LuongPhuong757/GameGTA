// Kyoto as the story uses it: its own measure, u east along it and v south
// toward its great gate (../../island/sights/garden.js); what the enemy has
// put up there to stand behind; who watches it (stealth.js); and where the
// dice may put the device, the ledger and the way out. Plain data.
const X = -815, Z = -1034
export const kyoto = (u, v, y = -19.2) => [X+u,Z+v,y]
const flat = (u, v) => [X+u,Z+v]

// The hill of the thousand gates: how high it is at v on its stair, its top,
// and the ground there, which lies four times as high over the street as any
// bridge: the stair, the landing at its head, the temple's stage and floor.
const RISE = 24/66.5, up = v => -19.2+Math.max(0,180-v)*RISE, CROWN = 4.8, HEAD = 113.5
const crown = (x, z) => {
  const u = x-X, v = z-Z
  if (u > 399.1 && u < 404.9 && v >= 95 && v < 180) return v > HEAD ? up(v) : CROWN
  if (u > 300 && u < 360 && v > 52 && v < 92) return CROWN+1.2
  return ((u-372)/44)**2+((v-72)/42.5)**2 < 1 ? CROWN+1.4 : null
}
// Moss and gravel all through, and no car comes (../ground.js).
export const HILLS = [[X+1,Z+1,X+451,Z+243],[X+299,Z+29,X+417,Z+181,crown]]

const work = (id, u, v, more) => ({id,name:'Kyoto '+id,x:X+u,z:Z+v,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
export const WORKS = [
  // At the head of the lane, before the pagoda.
  work('lane',226,106,{w:44,d:16,bags:[[-9,2,4.2],[10,-1,4.2]],barriers:[[-13,2],[14,-1]],crates:[[-8.6,.4]]}),
  // Between the pagoda and the pond: stores to pass behind.
  work('stores',160,64,{w:80,d:70,boxes:[[24,24],[6,8],[-14,-8],[-22,-30]],tents:[[14,-22,5.8,3.4,2.5],[-6,28,5.8,3.4,2.5]],crates:[[21,20],[2,6],[-12,-27]]}),
  // On the grass between the lane and the raked garden.
  work('dry',146,146,{w:80,d:80,boxes:[[14,-16],[-2,8],[10,28]],bags:[[-36,0,4.2],[-28,42,4.2]],crates:[[11,-18]]}),
  // By the golden pavilion, on the land side.
  work('gold',112,28,{w:40,d:20,stack:true,bags:[[-8,5,4.2],[-20,3,4.2]],tents:[[-6,-7,5.8,3.4,2.5]],crates:[[-14,-4]],lamps:[[1,-5]]}),
  // Before the dancers' stage.
  work('stage',306,160,{w:40,d:50,boxes:[[-14,-16],[-2,10],[6,-24],[-24,-26]],bags:[[2,-6,4.2]],crates:[[-12,-12]]}),
  // Where the thousand gates begin.
  work('gates',243,222,{w:44,d:40,stack:true,bags:[[2,-8,4.2],[12,4,4.2],[-14,-9,5,1]],barriers:[[-6,-11],[-3.4,-11]],crates:[[11,1.6]]}),
  // On the hill, before the temple: something to be behind at the head of the
  // stair, for him who comes up it, and then across the court and back for
  // both; to the south and the north of the temple the ways round it.
  work('summit',397,66,{y:24,w:44,d:84,stack:true,flag:[-4.6,-14,8.4,1.5],
    bags:[[6.2,40.4,2.4],[3.9,34.6,2.6],[-3.6,31,4.2],[8.6,28,3.6],[2.2,21.4,4.2],[-4.4,17.6,3,1],[9.4,15.6,3.6],[0,10,4.2],[8.4,5,3.6],[-4.6,-7.4,3,1],[2.4,-5,4.2],[-17,37,3.6,1],[-19,-24.6,3.6,1]],
    walls:[[10.4,22,3.4,1]],barriers:[[-6.4,24.6],[5.8,13.2]],boxes:[[7.4,-11.6]],tents:[[-2.2,-19,5.8,3.4,2.5]],towers:[[9.2,-3.4]],crates:[[-5.4,34.4],[6,-16]],lamps:[[11.6,33],[-5.6,6],[10.6,-7.6]]}),
  // Outside the north gate: a road-block in the crossing, his car behind it.
  // Under the wall and in the road there is something for him who comes out.
  work('crossing',312,-22,{w:78,d:46,stack:true,flag:[8,-8.6,7.4,1.3],
    bags:[[-29,17.4,3.6],[-40,17.6,3.6],[-22,12.6,4.2],[-24,2,3.6,1],[-14,8,4.2],[-13,-3,3.6,1],[-3,6,4.2,1],[-3.6,-5,4.2,1],[4,12,4.2],[3,-12,4.2]],
    walls:[[-7.6,1,3.4,1]],barriers:[[-19,-8.4],[-16.4,-8.4],[-9,14.6],[-6.4,14.6]],boxes:[[-1,17]],tents:[[13,-9,5.8,3.4,2.5]],towers:[[9,2.4]],crates:[[-17,-1],[11,9]],lamps:[[6.6,-12],[10.6,14]]})
]

// What the stone of the temple's floor lacks: steps up to it, a third of a
// metre each, east, south and north: [u, v, w, d, how high].
const TREAD = .9, RISER = .35
export const STEPS = [1,2,3].flatMap(k => { const out = (3-k+.5)*TREAD, h = k*RISER; return [[389+out,72,TREAD,9,h],[376,98+out,8,TREAD,h],[376,46-out,8,TREAD,h]] })
  .map(([u,v,w,d,h]) => ({x:X+u,z:Z+v,w,d,h,y:CROWN+h/2,yaw:0,tag:'building',grip:true,camera:true}))

// The device and the man on it, by the dice (`set`): at the head of the west
// lane or of the east one; and where its key lies, a way off.
export const SETS = [
  {lane:kyoto(204.5,203),on:kyoto(200,102),sheet:kyoto(180,100)},
  {lane:kyoto(247.5,203),on:kyoto(252,102),sheet:kyoto(268,104)}]

// The three places that may hold the ledger (`hide`), and the way there of
// the one who spares him: from where he comes, round a corner, and away.
// `post`: what they call those who stand there.
const NOON = 0, NORTH = Math.PI
export const HIDES = [
  {id:'gold',post:'bờ hồ',ledger:kyoto(94,60.4),brother:{from:flat(101,51),by:[],stand:kyoto(101,60.2),away:[[101,46],[101,37],[127,37],[127,14]].map(([u,v]) => flat(u,v))}},
  {id:'hall',post:'vườn cát',ledger:kyoto(96,190.6),brother:{from:flat(117.5,200),by:[flat(117.5,190.6)],stand:kyoto(103.5,190.6),away:[[117.5,190.6],[117.5,214],[140,214]].map(([u,v]) => flat(u,v))}},
  {id:'stage',post:'sân khấu',ledger:kyoto(330,161.5),brother:{from:flat(341,172),by:[flat(341,161.5)],stand:kyoto(337.5,161.5),away:[[341,161.5],[341,190],[370,196]].map(([u,v]) => flat(u,v))}}]
export const brother = now => ({...HIDES[now.run?.rolls?.hide ?? 0].brother,fate:'brother',shot:'brother-shot'})

// Who watches it, by teams of no more than three: each walks from point to
// point of his `beat`, or stands at its only one, facing `yaw` (0: south);
// `plate`: behind a shield; `pair`, `when`, `roll`: see stealth.js. Those of
// the lanes are there till the bell has rung; more of them if the squad did not
// come between two watches, or lost the boat; and more by the ledger once they are warned.
const still = {kyoto:null}
export const WATCH = [
  {name:'street',when:still,men:[{beat:[[222,186],[222,126]]}]},
  {name:'late',when:{...still,shift:null},men:[{beat:[[230,130],[230,190]]}]},
  // Before the houses, on the side the device is not.
  ...[[240,252],[212,200]].map(([a,b],k) => ({name:'porch',when:{...still,barge:['lost',null]},roll:['set',k],men:[{beat:[[a,206],[b,206]]}]})),
  ...[204.5,247.5].map((u,k) => ({name:'alley',when:still,roll:['set',k],men:[{beat:[[u,150]],yaw:NORTH}]})),
  // On the pagoda's far side from the device, and round to look.
  ...[243,209].map((u,k) => ({name:'cross',when:still,roll:['set',k],men:[{beat:[[u,101],[u,68]]},{beat:[[232,110],[220,110]],pair:true}]})),
  ...[200,252].map((u,k) => ({name:'set',when:still,roll:['set',k],men:[{beat:[[u,104.5]],yaw:NORTH}]})),
  // The golden pavilion, over the stores and the pond.
  {name:'garden',roll:['hide',0],men:[{beat:[[196,60],[196,28],[176,28]]},{beat:[[158,88],[158,58]]}]},
  {name:'gold',roll:['hide',0],men:[{beat:[[72,36.8],[106,36.8]],plate:true},{beat:[[126,52],[126,24]]},{beat:[[106,41]],yaw:1.2,pair:true}]},
  {name:'gold+',roll:['hide',0],when:{kyoto:'loud'},men:[{beat:[[112,52]],yaw:1.2}]},
  // The long hall, over the raked garden.
  {name:'rake',roll:['hide',1],men:[{beat:[[60,148],[125,148]]},{beat:[[134,186],[134,150]]}]},
  {name:'hall',roll:['hide',1],men:[{beat:[[80,191]],yaw:-Math.PI/2},{beat:[[50,190],[50,160]],pair:true}]},
  {name:'hall+',roll:['hide',1],when:{kyoto:'loud'},men:[{beat:[[106,190],[88,190]]}]},
  // The dancers' stage, over the east gardens.
  {name:'dance',roll:['hide',2],men:[{beat:[[318,160],[342,160]]},{beat:[[318,184]],yaw:-Math.PI/2}]},
  {name:'east',roll:['hide',2],men:[{beat:[[300,140],[300,180]]},{beat:[[282,150],[282,176]],pair:true}]},
  {name:'dance+',roll:['hide',2],when:{kyoto:'loud'},men:[{beat:[[312,150]],yaw:-Math.PI/2}]}
].map(t => ({...t,men:t.men.map(m => ({yaw:NOON,...m,beat:m.beat.map(([u,v]) => flat(u,v))}))}))

// The two ways out (`out`), barred till someone opens them: up the stair of
// the thousand gates to the temple on the hill, or by the bamboo walk to the
// north gate; `foot` where each begins, `bar` before what bars it.
export const BREAKS = [
  {id:'stair',kind:'door',x:X+402,z:Z+171,yaw:0,w:5.6,d:.3,h:2.7,y:up(171),done:'Cổng lên đền đã mở'},
  {id:'north',kind:'door',x:X+278,z:Z+1.4,yaw:0,w:11.6,d:.3,h:2.7,y:-19.2,done:'Cổng bắc đã mở'}]
export const WAYS = [
  {id:'stair',foot:kyoto(257,214),bar:kyoto(402,174,up(174)),end:kyoto(394.6,72,4.8),within:4},
  {id:'north',foot:kyoto(278.5,124),bar:kyoto(278,4.6),end:[-484.5,-1077.5,-19.2],within:5}]

// Who holds the end of each of them (summit.js), and where those come from who
// join in. `men`: {at, role, plate, high, patch}, the first six for one player
// alone and all for more; `patch`: which part of it he keeps; `faces`: the way
// they look while no one is there; `front`: where more of them come from, out
// of the player's sight, never from behind him. `low`: where those are about who
// were left behind, at its foot; `rise`: where they set out from once there is
// shooting at the end, and `trail`, the way they come; `mouth`: where that is
// seen to be from up there.
const DECK = 4.37
export const TOPS = WAYS.map((w, k) => {
  const all = list => list.map(([u,v]) => ({x:X+u,z:Z+v})), one = (u, v, o = {}) => ({...all([[u,v]])[0],patch:0,...o})
  return {...w,...k ? {
    at:kyoto(306,-18),faces:Math.atan2(34,-20),eye:all([[330,-34]])[0],patches:all([[305,-16],[317,-24]]).map((p,n) => ({...p,r:n ? 9 : 10})),
    men:[one(319,-30,{role:'captain',patch:1}),one(301.5,-23,{plate:true}),one(321,-19.6,{high:DECK,patch:1}),one(311,-27,{role:'bomber',patch:1}),one(311.6,-13),one(306,-31),one(318,-13,{patch:1}),one(303,-10)],
    front:all([[318,-66],[324,-70],[314,-62],[322,-62],[328,-68],[318,-72],[326,-60],[356,-44]]),
    low:all([[262,106],[250,107],[240,108],[268,127],[262,99],[246,100],[256,109],[272,120]]),
    rise:all([[262,66],[294,66],[266,82],[290,84],[260,50],[296,48],[272,96],[284,100]]),trail:all([[278,40],[278,5],[279.4,-3.4]]),mouth:all([[278,2]])[0]
  } : {
    at:kyoto(399,90,CROWN),faces:Math.PI,eye:all([[396,40]])[0],patches:all([[400,84],[398,64]]).map((p,n) => ({...p,r:n ? 9 : 10})),
    men:[one(394.6,66,{role:'captain',patch:1}),one(400.6,82,{plate:true}),one(406.2,62.6,{high:24+DECK,patch:1}),one(396.4,58,{role:'bomber',patch:1}),one(394.4,88),one(406,79),one(404.4,73,{patch:1}),one(395,79)],
    front:all([[372,39],[380,37],[364,40],[386,39],[352,44],[350,100],[358,104],[346,62]]),
    low:all([[372,214],[352,214],[338,216],[360,219],[324,214],[384,217],[344,221],[330,219]]),
    rise:all([[402,205],[396,208],[391,209],[386,208],[381,209],[376,208],[371,209],[366,208]]),trail:all([[402,206],[402,181],[402,112],[401.6,99]]),mouth:all([[402,112]])[0]
  }}
})
