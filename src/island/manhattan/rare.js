// The rare cars as the fleet takes them (world/street/fleet.js): their size,
// cabin, colours and drawing. How they drive is in soldier/garage.js.
import {rare} from '../../world/street/motors/rare.js'
import {readKit,vehicleGeometry,vehiclePaint,copies,sheet,packed} from '../../render/kit.js'

// size: width, height, length. cabin: hood height, the cabin's width and
// length, and its middle's place along the car. axle: half the wheelbase.
const spec = (type,size,cabin,axle,lamp) => ({size,cabin,axle,lamp,draw:rare[type]})
export const SPECS = {
  g:spec('g',[1.98,1.97,4.87],[1.2,1.72,3.17,-.6],1.42,[.66,.9]),
  nine:spec('nine',[1.85,1.27,4.56],[.88,1.4,2.3,-.35],1.23,[.66,.63]),
  bull:spec('bull',[2.1,1.14,4.94],[.84,1.4,2.2,-.45],1.35,[.72,.46]),
  saloon:spec('saloon',[1.92,1.51,5.47],[1.02,1.66,3.2,-.45],1.68,[.7,.7]),
  grand:spec('grand',[2.06,1.95,5.38],[1.24,1.8,3.7,-.7],1.53,[.76,.8])
}
export const PAINTS = {
  g:[0x16171a,0xe9e8e3,0x4b5340,0x8b8f94],
  nine:[0xc9ccd1,0xb3202a,0x3f6f9e,0xe8e6de,0x5d6066],
  bull:[0xe8b400,0xd9560f,0x5c9a1f,0xece9e2],
  saloon:[0x0e0f12,0xb9bcc2,0x3a0f17,0x1b2a44],
  grand:[0x111214,0x111214,0xe6e4de,0x1f2b40]
}

// The types whose detailed models are made (tools/street/README.md): they
// are in data/street/rare.bin and rare.webp, and are drawn near the player in
// place of the simple shapes. A type not in this list keeps its simple shape.
export const BAKED = ['g','nine','bull','saloon','grand']
export async function refitRare(ctx, _, drawn, all) {
  if (!BAKED.length) return
  let kit
  // Not before the page is up, if it is still to be: five of them are parked in
  // all the city, and theirs is the largest file but one.
  await ctx.entered
  try { const [bin,vehicles] = await Promise.all([packed('rare.bin'),sheet('rare.webp')]); kit = Object.assign(readKit(bin),{vehicles}) } catch { return }
  const paint = vehiclePaint(ctx,kit)
  // That corner of the city's own sheet is red glass; on this one it is a
  // car. And no lamp here is a sign on a roof, however high it stands.
  paint.vertexShader = paint.vertexShader.replace('uv.y>.5&&uv.x>.75&&!ahead','false').replace('if(position.y>1.3)','if(false)')
  const fresh = []
  for (const type of BAKED) if (drawn[type] && kit.meshes[type]) for (const lod of [0,1]) {
    const old = drawn[type].meshes[lod], m = copies(ctx,type+' · detailed · '+lod,vehicleGeometry(kit,type,lod),paint,old.instanceMatrix.count,['coat','travel','movement'])
    drawn[type].meshes[lod] = m
    all[all.indexOf(old)] = m
    ctx.scene.remove(old); old.geometry.dispose(); old.dispose()
  }
}
