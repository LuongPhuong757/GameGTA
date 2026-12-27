// Kyoto as the story uses it: its own measure, u east along it and v south
// toward its great gate (../../island/sights/garden.js); what the enemy has
// put up there to stand behind; and who watches it (stealth.js). Plain
// data.
const X = -815, Z = -1034
export const kyoto = (u, v, y = -19.2) => [X+u,Z+v,y]

// Moss and gravel all through, and no car comes (../ground.js).
export const HILLS = [[X+1,Z+1,X+451,Z+243]]

const work = (id, u, v, more) => ({id,name:'Kyoto '+id,x:X+u,z:Z+v,yaw:0,watch:[],bags:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
export const WORKS = [
  // At the head of the lane, before the pagoda.
  work('lane',226,106,{w:44,d:16,bags:[[-9,2,4.2],[10,-1,4.2]],barriers:[[-13,2],[14,-1]],crates:[[-8.6,.4]]}),
  // Between the pagoda and the pond: stores to pass behind.
  work('stores',160,64,{w:80,d:70,boxes:[[24,24],[6,8],[-14,-8],[-22,-30]],tents:[[14,-22,5.8,3.4,2.5],[-6,28,5.8,3.4,2.5]],crates:[[21,20],[2,6],[-12,-27]]}),
  // By the golden pavilion, on the land side.
  work('gold',112,28,{w:40,d:20,stack:true,bags:[[-8,5,4.2],[-20,3,4.2]],tents:[[-6,-7,5.8,3.4,2.5]],crates:[[-14,-4]],lamps:[[1,-5]]}),
  // Where the thousand gates begin.
  work('gates',243,222,{w:44,d:40,stack:true,bags:[[2,-8,4.2],[12,4,4.2],[-14,-9,5,1]],barriers:[[-6,-11],[-3.4,-11]],crates:[[11,1.6]]})
]

// Who watches it, by teams of no more than three: each walks from point to
// point of his `beat`, or stands at its only one, facing `yaw` (0: south);
// `plate`: behind a shield.
export const WATCH = [
  {name:'lane',men:[{beat:[[222,186],[222,126]]},{beat:[[212,101],[246,101]]}]},
  {name:'garden',men:[{beat:[[196,60],[196,28],[176,28]]},{beat:[[158,88],[158,58]]}]},
  {name:'gold',men:[{beat:[[72,36.8],[106,36.8]],plate:true},{beat:[[126,52],[126,24]]},{beat:[[106,41]],yaw:1.2}]}
].map(t => ({...t,men:t.men.map(m => ({yaw:0,...m,beat:m.beat.map(([u,v]) => [X+u,Z+v])}))}))

// The one who spares him: round the pavilion's east side, out along its
// terrace, and back the way he came.
export const BROTHER = {from:kyoto(101,51),stand:kyoto(101,60.2),away:[[101,46],[101,37],[127,37],[127,14]].map(([u,v]) => [X+u,Z+v])}
