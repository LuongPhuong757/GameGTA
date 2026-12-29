// How many cars stand about, for whoever wants one: at places spread over
// the whole map and at every place of every chapter, how many are within
// 100 m, how far it is to the nearest, and the least distance between any two.
// The same city as in the game, laid out here without a browser.
//
//   node tools/soldier/cars.mjs [--all] [--apart 44]
//
// `--all`: a line for every place. `--apart`: with that least distance between
// two; 0: with all there were before they were thinned out.
import {readFileSync} from 'node:fs'
import {readPlan} from '../../src/island/plan.js'
import {traffic} from '../../src/island/traffic/routes.js'
import {repaint} from '../../src/island/manhattan/fleet.js'
import {emptied} from '../../src/island/traffic/index.js'
import {desert} from '../../src/island/traffic/deserted.js'
import {showroom} from '../../src/island/traffic/showroom.js'
import {APART,scarce} from '../../src/island/traffic/scarce.js'
import {SHOWCARS} from '../../src/coast/shore/layout.js'
import {chapters} from '../../src/soldier/story/chapters.js'

export const REACH = 100
export const plan = readPlan(JSON.parse(readFileSync(new URL('../../data/island/plan.json',import.meta.url),'utf8')))
export function city(apart = APART) {
  const ctx = {deserted:true,showcars:SHOWCARS.map(c => ({...c}))}, made = traffic(plan)
  repaint(made)
  if (apart === APART) return emptied(ctx,made)
  desert(ctx,made); showroom(ctx,made)
  if (apart) made.parked = scarce(made.parked,apart)
  return made
}
// The middle of streets where cars park, each as far as can be from those before.
export function places(n = 40) {
  const all = plan.streets.filter(s => s.cls < 2 && s.oneway !== 2 && s.points.length >= 4).map(s => { const k = Math.floor(s.points.length/4)*2; return [(s.points[k]+s.points[k-2])/2,(s.points[k+1]+s.points[k-1])/2] })
  const from = [all[0]], far = all.map(() => Infinity)
  while (from.length < n) {
    const [x,z] = from.at(-1)
    let best = 0
    all.forEach((p,k) => { far[k] = Math.min(far[k],Math.hypot(p[0]-x,p[1]-z)); if (far[k] > far[best]) best = k })
    from.push(all[best])
  }
  return from
}
export function count(cars, x, z, r = REACH) {
  const near = cars.filter(c => Math.abs(c.x-x) < r && Math.abs(c.z-z) < r && Math.hypot(c.x-x,c.z-z) < r)
  let gap = Infinity
  near.forEach((a,i) => { for (let j = 0; j < i; j++) gap = Math.min(gap,Math.hypot(a.x-near[j].x,a.z-near[j].z)) })
  let first = Infinity
  for (const c of cars) first = Math.min(first,Math.hypot(c.x-x,c.z-z))
  return {n:near.length,gap,first,rare:near.filter(c => ['g','nine','bull','grand','saloon'].includes(c.type)).length}
}
// Every place a chapter has: where it starts and what its beats have.
export function stops(chapter) {
  const out = [], start = chapter.start?.position ?? (chapter.from && [chapter.from[0],0,chapter.from[1]])
  out.push(['start',...start ? [start[0],start[2]] : [32,22]])
  for (const [k,b] of (chapter.beats ?? []).entries()) if (b.on && !out.some(o => Math.hypot(o[1]-b.on[0],o[2]-b.on[1]) < 12)) out.push([`${k} ${b.place ?? b.what}`,b.on[0],b.on[1]])
  return out
}

if (import.meta.main) {
  const all = process.argv.includes('--all'), k = process.argv.indexOf('--apart'), {parked} = city(k > 0 ? +process.argv[k+1] : APART), row = v => Number.isFinite(v) ? v.toFixed(0) : '-'
  console.log(`${parked.length} cars in all, ${parked.filter(c => c.left).length} of them left in the road`)
  const report = (name, list) => {
    const got = list.map(([what,x,z]) => ({what,x,z,...count(parked,x,z)}))
    if (all) for (const o of got) console.log(`   ${o.what.padEnd(18)} (${o.x.toFixed(0)}, ${o.z.toFixed(0)})  ${o.n} cars, ${o.rare} rare, least ${row(o.gap)} m apart, the nearest ${row(o.first)} m off`)
    const n = got.map(o => o.n).sort((a,b) => a-b)
    console.log(`${name}: ${got.length} places, ${n[0]}-${n.at(-1)} cars, middle ${n[n.length>>1]}; in 5-10: ${n.filter(v => v >= 5 && v <= 10).length}; least apart ${row(Math.min(...got.map(o => o.gap)))} m`)
  }
  report('spread over the map',places().map(([x,z],k) => ['street '+k,x,z]))
  for (const c of chapters) report('chapter '+c.number,stops(c))
}
