// Kyoto as the story uses it: its own measure, u east along it and v south
// toward its great gate (../../island/sights/garden.js); what the enemy has
// put up there to stand behind; who watches it (stealth.js); and where the
// dice may put the device, the ledger and the way out. Plain data.
const X = -815, Z = -1034
export const kyoto = (u, v, y = -19.2) => [X+u,Z+v,y]
const flat = (u, v) => [X+u,Z+v]

// Moss and gravel all through, and no car comes (../ground.js).
export const HILLS = [[X+1,Z+1,X+451,Z+243]]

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
  work('gates',243,222,{w:44,d:40,stack:true,bags:[[2,-8,4.2],[12,4,4.2],[-14,-9,5,1]],barriers:[[-6,-11],[-3.4,-11]],crates:[[11,1.6]]})
]

// The device and the man on it, by the dice (`set`): at the head of the west
// lane or of the east one; and where its key lies, a way off.
export const SETS = [
  {lane:kyoto(204.5,203),on:kyoto(200,102),sheet:kyoto(180,100)},
  {lane:kyoto(247.5,203),on:kyoto(252,102),sheet:kyoto(268,104)}]

// The three places that may hold the ledger (`hide`), and the way there of
// the one who spares him: from where he comes, round a corner, and away.
const NOON = 0, NORTH = Math.PI
export const HIDES = [
  {id:'gold',ledger:kyoto(94,60.4),brother:{from:flat(101,51),by:[],stand:kyoto(101,60.2),away:[[101,46],[101,37],[127,37],[127,14]].map(([u,v]) => flat(u,v))}},
  {id:'hall',ledger:kyoto(96,190.6),brother:{from:flat(117.5,200),by:[flat(117.5,190.6)],stand:kyoto(103.5,190.6),away:[[117.5,190.6],[117.5,214],[140,214]].map(([u,v]) => flat(u,v))}},
  {id:'stage',ledger:kyoto(330,161.5),brother:{from:flat(341,172),by:[flat(341,161.5)],stand:kyoto(337.5,161.5),away:[[341,161.5],[341,190],[370,196]].map(([u,v]) => flat(u,v))}}]
export const brother = now => ({...HIDES[now.run?.rolls?.hide ?? 0].brother,fate:'brother'})

// Who watches it, by teams of no more than three: each walks from point to
// point of his `beat`, or stands at its only one, facing `yaw` (0: south);
// `plate`: behind a shield; `pair`, `when`, `roll`: see stealth.js. Those of
// the lanes are there till the bell has rung; more of them if the squad came
// late, or lost the boat; and more by the ledger once they are warned.
const still = {kyoto:null}
export const WATCH = [
  {name:'street',when:still,men:[{beat:[[222,186],[222,126]]}]},
  {name:'late',when:{...still,shift:[null,'late']},men:[{beat:[[230,130],[230,190]]}]},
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
const RISE = 24/66.5, up = v => -19.2+Math.max(0,180-v)*RISE
export const BREAKS = [
  {id:'stair',kind:'door',x:X+402,z:Z+171,yaw:0,w:5.6,d:.3,h:2.7,y:up(171),done:'Cổng lên đền đã mở'},
  {id:'north',kind:'door',x:X+278,z:Z+1.4,yaw:0,w:11.6,d:.3,h:2.7,y:-19.2,done:'Cổng bắc đã mở'}]
export const WAYS = [
  {id:'stair',foot:kyoto(257,214),bar:kyoto(402,174,up(174)),end:kyoto(397,94,4.8),within:4},
  {id:'north',foot:kyoto(278.5,124),bar:kyoto(278,4.6),end:[-484.5,-1077.5,-19.2],within:5}]
