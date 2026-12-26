// Download what Saigon is built from: OpenStreetMap's roads, buildings,
// water, parks and land use for the middle of Ho Chi Minh City, into a
// folder outside the repository. One request at a time, with a pause.
//
//   SAIGON_DATA=/path/to/raw node tools/saigon/fetch.mjs [--force]
//
// The data is © OpenStreetMap contributors, under the ODbL.
import {mkdirSync,existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

const root = process.env.SAIGON_DATA, force = process.argv.includes('--force')
if (!root || process.argv.includes('--help')) {
  console.log('Usage: SAIGON_DATA=<folder outside the repo> node tools/saigon/fetch.mjs [--force]')
  process.exit(root ? 0 : 1)
}
mkdirSync(root,{recursive:true})
const S = 10.755, W = 106.680, N = 10.808, E = 106.745, MS = (S+N)/2, ME = (W+E)/2
const box = (s,w,n,e) => `(${s},${w},${n},${e})`, B = box(S,W,N,E)
const built = b => `(way[building]${b};relation[building]${b};way["building:part"]${b};);`
const queries = {
  roads:`way[highway]${B};`,
  water:`(way[natural=water]${B};relation[natural=water]${B};way[waterway]${B};way[leisure=park]${B};relation[leisure=park]${B};way[leisure=garden]${B};way[landuse=grass]${B};way[bridge]${B};way[man_made=bridge]${B};);`,
  b1:built(box(S,W,MS,ME)),b2:built(box(S,ME,MS,E)),b3:built(box(MS,W,N,ME)),b4:built(box(MS,ME,N,E)),
  use:`(way[landuse]${B};relation[landuse]${B};way[amenity~"school|university|hospital|college|place_of_worship"]${B};way[natural~"wood|scrub|wetland|grassland"]${B};way[railway~"light_rail|subway|rail|construction"]${B};way[leisure~"pitch|golf_course|sports_centre|stadium"]${B};way[place=square]${B};);`
}
const wait = ms => new Promise(resolve => setTimeout(resolve,ms))
for (const [name,query] of Object.entries(queries)) {
  const file = join(root,name+'.json')
  if (existsSync(file) && !force) { console.log('kept',name); continue }
  for (let attempt = 0;; attempt++) {
    const r = await fetch('https://overpass-api.de/api/interpreter',{method:'POST',
      headers:{'User-Agent':'data-client/1.0'},body:new URLSearchParams({data:`[out:json][timeout:120];${query}out geom;`})})
    if (r.ok) { writeFileSync(file,await r.text()); console.log('fetched',name); break }
    if (attempt === 6) throw new Error(name+' '+r.status)
    await wait(6000*(attempt+1))
  }
  await wait(3000)
}
