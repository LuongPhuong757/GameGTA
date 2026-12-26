// The photographed surfaces of the places built in full detail: one picture
// and one relief each, layers of two texture arrays (paint.js). Made by
// tools/street/places.mjs from Poly Haven (CC0). Worker-safe.
// id: whose picture. tint: its colours made ours, as light. size: metres
// across. kind: which of the sixteen kinds it shines as (world/batch.js).
// mean: its middle colour, shown until the picture is here (the tool tells).
export const LAYERS = [
  {name:'wood',id:'weathered_brown_planks',tint:[2.7,2.35,2],size:2.6,kind:6,mean:[150,112,80]},
  {name:'beam',id:'dark_wooden_planks',tint:[2.1,1.7,1.4],size:2.2,kind:6,mean:[117,95,73]},
  {name:'plaster',id:'white_plaster_02',tint:[2.35,2.12,1.8],size:3,kind:0,mean:[187,171,144]},
  {name:'stone',id:'stacked_stone_wall',tint:[1.4,1.95,2.9],size:2,kind:2,mean:[108,92,80]},
  {name:'roof',id:'roof_slates_02',tint:[1.15,1,.9],size:2.4,kind:2,mean:[139,121,101]},
  {name:'green',id:'green_rough_planks',tint:[1.5,1.6,1.5],size:1.1,kind:6,mean:[101,124,107]},
  {name:'cobble',id:'cobblestone_floor_08',tint:[1,.97,.95],size:3.2,kind:2,mean:[135,127,116]},
  {name:'turf',id:'sparse_grass',tint:[1.1,2.2,2.4],size:3,kind:2,mean:[79,86,35]},
  {name:'ashlar',id:'medieval_blocks_06',tint:[1.7,1.95,2.3],size:4.6,kind:2,mean:[148,128,110]},
  {name:'stucco',id:'red_plaster_weathered',tint:[1.7,3.6,4.3],size:3.4,kind:0,mean:[186,183,159]},
  {name:'worn',id:'damaged_plaster',tint:[1.75,1.85,1.75],size:3.2,kind:0,mean:[188,170,145]},
  {name:'brick',id:'medieval_red_brick',tint:[1.35,1.25,1.2],size:2.2,kind:1,mean:[143,105,83]},
  {name:'pantile',id:'clay_roof_tiles_02',tint:[1.75,2.35,3.3],size:3,kind:2,mean:[176,112,74]},
  {name:'marble',id:'marble_01',tint:[1.35,1.6,2.35],size:2.4,kind:0,mean:[200,192,177]},
  {name:'slabs',id:'large_grey_tiles',tint:[1.7,1.6,1.45],size:3.4,kind:2,mean:[157,146,127]},
  {name:'kawara',id:'grey_roof_tiles',tint:[1.15,1.25,1.9],size:3,kind:2,mean:[93,92,92]},
  {name:'thatch',id:'thatch_roof_angled',tint:[2.1,1.8,1.5],size:1.7,kind:6,mean:[109,96,81]},
  {name:'gravel',id:'gravel_floor',tint:[1.25,1.6,2.4],size:2.2,kind:2,mean:[170,157,143]},
  {name:'ishi',id:'japanese_stone_wall',tint:[1.6,1.5,1.35],size:2.6,kind:2,mean:[147,138,122]},
  // Cut out, four rows of two metres by half a metre: two of flowers over
  // the rim of a box, one of grass, one of low shrubs.
  {name:'flora',id:'flora',cut:true,size:2,kind:0,mean:[105,110,65]},
  // Three spruces side by side.
  {name:'firs',id:'firs',cut:true,size:1,kind:0,mean:[84,97,51]}
]
export const WIDTH = 1024, RELIEF = 512
export const layerOf = Object.fromEntries(LAYERS.map((l,i) => [l.name,i]))
// How a vertex tells its surface: a kind of the shared paint as it is; a
// layer laid from the side it faces, in metres of the world (WORLD); or a
// layer or kind of the detailed builder's own vertices (build.js: UV, KIND).
export const WORLD = 32, UV = 64, KIND = 96
// A style for a Batch: the photographed layer near, `far` its plain colour.
export const real = (name,far,tint = 0x808080) => ({color:tint,kind:WORLD+layerOf[name],far})
// The tint that gives a layer the colour asked for (0xrrggbb), and a style
// for a Batch so coloured.
export const toward = (name,hex) => [16,8,0].map((s,i) => (hex>>s&255)/LAYERS[layerOf[name]].mean[i])
export const dyed = (name,hex,far = {}) => real(name,{color:hex,kind:'ceramic',...far},toward(name,hex).reduce((n,v) => n*256+Math.min(255,Math.round(128*v)),0))
