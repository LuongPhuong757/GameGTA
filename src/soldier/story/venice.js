// Venice as the story uses it: its own measure, u east along it and v
// south, from the corner of its lagoon (../../island/sights/lagoon.js); and
// what the enemy has put up there, on the pattern of the posts
// (../posts.js), to fight from behind. None of it can be taken.
const X = -1525, Z = 1167
export const venice = (u, v, y = -19.2) => [X+u,Z+v,y]

// Where the ground goes up over bridges and no car comes (../ground.js).
export const HILLS = [[X-14,Z-14,X+452,Z+651]]

const work = (id, u, v, more) => ({id,name:'Venice '+id,x:X+u,z:Z+v,yaw:0,watch:[],barriers:[],tents:[],crates:[],lamps:[],stack:false,...more})
export const WORKS = [
  // The first square, by its well.
  work('square',352.5,58,{w:24,d:14,
    bags:[[-7,1.6,4.2],[7,-3,4.2],[-9,-9.5,3,1]],barriers:[[5,4.6],[7.6,4.6]],crates:[[-8.4,-.6]]}),
  // St Mark's: a camp in the middle third of it, with ammunition. What else
  // there is to stand behind is the square's own (../../island/sights/calle.js).
  work('mark',315,399,{w:46,d:40,stack:true,flag:[1.4,-3.3,8.8,1.4],
    bags:[[0,2.4,5],[12,-6.4,5,1],[12,7.6,5,1],[-9.6,0,5,1],[-13,10,4.2],[7.4,-14,4.2],[5.6,13.4,5],[18,1,4.2,1]],
    walls:[[-6,-17,6.4],[-4,18.6,6.4]],barriers:[[-3.4,9.4],[-.8,9.4],[16,-15.6],[18.6,-15.6]],
    tents:[[-5.2,-5.2,5.8,3.4,2.5]],crates:[[14.2,.4],[-15.6,-7],[-14.6,3.4]],lamps:[[9.6,-3.4],[-11.4,4]]}),
  // Before the church where Lâm hides.
  work('church',337.7,528,{w:28,d:14,bags:[[-6,1.4,4.2],[7,1.2,4.2],[-11.5,-3,3.6,1],[1,5.4,3]],crates:[[-8,-2.4]]})
]

// The ways Lâm takes when he runs from the player (../quarry.js), from the
// well south or round about to the second canal: over the great bridge's back
// and down its side to a corner with water on two sides; by the small bridge
// to the second well; and along the east canal to its far corner. Each point
// is in sight of the next (test/soldier-quarry.test.mjs); how high the ground
// is he finds for himself.
export const FLIGHTS = [
  [[354,72],[354.5,80.5],[356.5,100.5],[354.5,124.5],[352.5,145.5],[341.5,146.5],[330.5,157.5],[309.5,158.5],[304.5,159.5],[296.5,158.5],[292,160],[291.5,167.5],[322.5,167.5],[327.5,170.5],[325.5,190.5],[323.5,201.5],[324.5,206.5],[317.5,209.5],[304.5,208.5]],
  [[340,66.5],[312.5,66.8],[308.8,67.2],[308.5,82.5],[312.5,86.5],[313.5,92.5],[317.5,94.5],[325.5,93.5],[326.5,100.5],[325.5,106.5],[323.5,106.5],[323.5,124.5],[325.5,128.5],[326.5,141.5],[327.5,145.5],[335.5,150.5],[356.5,168.5],[356.5,212],[357.5,221.5],[361.5,225.5],[361.5,227.5],[368.5,234.5],[370.5,238.5]],
  [[361.5,67.5],[429.5,67.5],[431.5,70.5],[431.5,92.5],[415.5,94.5],[396.5,94.5],[396.5,106.5],[420.5,105.5],[429.5,106.5],[430.5,107.5],[431.5,110.5],[431.5,206.5]]
].map(way => way.map(([u,v]) => venice(u,v)))
