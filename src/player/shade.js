import * as T from 'three'
import {tries} from '../again.js'

// The figure's own shadow, drawn each frame into a small map of its own
// (render/shadows.js), needs none of the figure's finest triangles. A
// shadow geometry shares the figure's vertices, skin and colours and has an
// index of its own: at first the figure's, then a simplified one of about a
// third of the triangles, worked out in a worker once play has begun. Every
// garment piece's edge stays in place, so no light leaks through a seam.
// The figure in the picture is untouched.
// Gives mesh its shadow geometry (mesh.userData.shadow), never to be
// disposed on its own: its attributes are the figure's.
export function shadowOf(mesh) {
  const g = mesh.geometry, s = new T.BufferGeometry()
  for (const [name,attribute] of Object.entries(g.attributes)) s.setAttribute(name,attribute)
  s.setIndex(g.index)
  s.name = 'shadow'
  mesh.userData.shadow = s
  return s
}

// Simplifies the shadows of the meshes given, once begin() has been called:
// before, they wait. work(index, position) resolves with the new index; by
// default a worker (shade-worker.js, simplify.js), made at the first job.
export function shadows({work = null} = {}) {
  let begun = false, worker = null, next = 0
  const queue = [], waiting = new Map()
  // One whose script did not come is made again, with its work (again.js):
  // else every figure's shadow would stay as heavy as the figure.
  const run = work ?? ((index,position) => tries(() => ask(index,position)))
  const ask = (index,position) => {
    worker ??= new Worker(new URL('./shade-worker.js',import.meta.url),{type:'module'})
    // Let go of the worker and its memory once nothing waits on it.
    worker.onmessage ??= ({data}) => {
      waiting.get(data.id)?.[0](data.index)
      waiting.delete(data.id)
      if (!waiting.size) { worker.terminate(); worker = null }
    }
    worker.onerror ??= error => {
      for (const [,fail] of waiting.values()) fail(error)
      waiting.clear()
      worker?.terminate()
      worker = null
    }
    const id = next++
    worker.postMessage({id,index:Uint32Array.from(index),position:Float32Array.from(position)})
    return new Promise((...ends) => waiting.set(id,ends))
  }
  const lighten = mesh => {
    const s = mesh.userData.shadow, g = mesh.geometry
    return run(g.index.array,g.getAttribute('position').array).then(index => {
      if (!index?.length) return
      const small = g.index.array instanceof Uint16Array ? Uint16Array.from(index) : index
      s.setIndex(new T.BufferAttribute(small,1))
    }).catch(error => console.warn('figure shadow',error))
  }
  return {
    add(mesh) {
      shadowOf(mesh)
      return begun ? lighten(mesh) : (queue.push(mesh),null)
    },
    begin() {
      if (begun) return Promise.resolve()
      begun = true
      return Promise.all(queue.splice(0).map(lighten))
    }
  }
}

// The page's: every figure made, every character and outfit.
export const figureShadows = shadows()
