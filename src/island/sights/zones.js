// The ground in Manhattan given over to places from elsewhere in the world
// (sights/index.js): each a ring in the island's frame, inside the kerbs of
// the streets that bound it. In the city on the bay (../bay) Venice is its old
// town and Kyoto its temples: the same places, moved. tools/island/clear.mjs takes the city's
// buildings, streets and parks out of the data within them. Plain data.
import {bay} from '../city.js'

const moved = (ring,dx,dz) => bay ? ring.map((v,i) => v+(i&1 ? dz : dx)) : ring, TO = {venice:[1303,-1487],kyoto:[-57,772]}
export const ZONES = {
  // Stuyvesant Town, 14th to 20th Street east of First Avenue.
  venice:moved([-1525,1167,-1080,1167,-1080,1662,-1250,1804,-1525,1804],...TO.venice),
  // Penn South, 23rd to 29th Street between Eighth and Ninth Avenue.
  kyoto:moved([-815,-1034,-363,-1034,-363,-790,-815,-790],...TO.kyoto),
  // The hospitals, 25th to 30th Street by the East River.
  eiffel:[-656,1166,-283,1166,-283,1350,-350,1375,-375,1383,-420,1391,-522,1394,-656,1394]
}
// The whole of Venice is water; its islands are built in it. Kyoto has a
// pond. Both are cut out of the land, down to the rivers' own water.
export const LAGOON = ZONES.venice
export const POND = {x:-728+(bay ? TO.kyoto[0] : 0),z:-944+(bay ? TO.kyoto[1] : 0),rx:50,rz:40,n:24}
// The pond's bank, q of the way in from its brim (1) to its middle (0).
export const brim = q => {
  const out = []
  for (let k = 0; k < POND.n; k++) {
    const a = 2*Math.PI*k/POND.n, r = q*(1+.09*Math.sin(3*a+.6)+.05*Math.sin(5*a))
    out.push(Math.round((POND.x+POND.rx*r*Math.cos(a))*2)/2,Math.round((POND.z+POND.rz*r*Math.sin(a))*2)/2)
  }
  return out
}
// Central Park's reservoir, as its data has it (../park/data.js), open to
// the same water, for the castle to stand in.
export const LAKE = [
  5057,-82,5046,-70.5,5039,-66.5,5022,-60.5,4999.5,-57,4976,-51.5,4948.5,-43,4928.5,-35,4909,-25.5,4854.5,7,4838,13,4820,14,
  4568.5,14,4505,16,4458,14,4314,14.5,4296,10,4272.5,-2,4263,-9,4255,-17,4247,-26,4238,-41,4231.5,-56,4229,-73,
  4228.5,-87,4238,-87,4238,-113.5,4228,-113.5,4228,-120.5,4230,-132,4232,-139,4242,-157,4249,-164,4261,-174,4272,-185,4287,-201,
  4293.5,-209.5,4307,-233,4311.5,-243,4321.5,-273,4324.5,-290,4326.5,-309.5,4326.5,-328.5,4317.5,-380.5,4314,-406,4312.5,-431,4313,-457.5,4317,-488,
  4321,-508,4330,-541.5,4337,-555.5,4341.5,-560.5,4351.5,-569.5,4358,-573.5,4365,-576.5,4560,-644,4587.5,-652,4597.5,-654.5,4617,-656,4640,-654,
  4660.5,-648,4671.5,-644,4690,-634,4703,-623.5,4715,-612,4727,-596,4733.5,-584,4747,-544.5,4756,-525,4763.5,-514,4788,-482.5,4794,-473,
  4807.5,-441,4816,-429.5,4821.5,-423.5,4831,-416,4842.5,-409,4849.5,-405.5,4857.5,-403.5,4886.5,-398.5,4903,-392.5,4911,-387,4931,-367.5,4939,-355,
  4945,-340.5,4953.5,-277.5,4956,-263.5,4964,-243,4976,-221,4993.5,-199.5,5012,-181,5031.5,-166.5,5048.5,-156,5055.5,-148,5061,-139.5,5067,-125,
  5067.5,-110,5064,-95.5
]
export const HOLES = [LAGOON,brim(1),LAKE]
// The castle's rock in it, land again.
export const ROCK = [4450,-324,4530,-324,4530,-276,4450,-276]

// The Swiss corner of Central Park: the Matterhorn on the great lawn, and
// the reservoir for a lake. The park's own lawns, woods and walks stay
// round it (park/features.js keeps its fittings out of these boxes).
export const ALPS = {x:3985,z:-357,w:372,d:262}
export const SWISS = [ALPS]
export const swiss = (x,z) => SWISS.some(b => Math.abs(x-b.x) < b.w/2 && Math.abs(z-b.z) < b.d/2)
