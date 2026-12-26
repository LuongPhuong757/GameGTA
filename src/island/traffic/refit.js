// Detailed cars (render/kit.js) in place of the fleet's two nearest drawings
// of each type. makes: type -> [the kit's model, blocks added to it].
import {copies,vehicleGeometry,vehiclePaint} from '../../render/kit.js'

export const refitter = makes => (ctx,kit,drawn,all) => {
  const paint = kit.vehiclePaint ??= vehiclePaint(ctx,kit)
  for (const [type,[make,blocks = []]] of Object.entries(makes)) if (drawn[type]) for (const lod of [0,1]) {
    const old = drawn[type].meshes[lod], m = copies(ctx,type+' · detailed · '+lod,vehicleGeometry(kit,make,lod,blocks),paint,old.instanceMatrix.count,['coat','travel','movement'])
    drawn[type].meshes[lod] = m
    all[all.indexOf(old)] = m
    ctx.scene.remove(old); old.geometry.dispose(); old.dispose()
  }
}
