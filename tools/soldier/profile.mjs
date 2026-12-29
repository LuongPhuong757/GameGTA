// What a recorded profile (five.mjs --profile) was spent on, under the names
// of the sources: node tools/soldier/profile.mjs out/x.cpuprofile out/maps [40]
// The build is one made with --sourcemap (vite build --mode trial --sourcemap --outDir out/maps).
import {existsSync,readFileSync} from 'node:fs'
import {SourceMapConsumer} from 'source-map-js'
const [file,build,most = 40] = process.argv.slice(2), {nodes,samples,timeDeltas} = JSON.parse(readFileSync(file)), maps = new Map(), lines = new Map()
function source(name) {
  if (!maps.has(name)) { const path = build+'/assets/'+name+'.map'; maps.set(name,existsSync(path) ? new SourceMapConsumer(JSON.parse(readFileSync(path))) : null) }
  return maps.get(name)
}
function title({functionName:f, url, lineNumber:l, columnNumber:c}) {
  const map = url ? source(url.split('/').pop()) : null, at = map?.originalPositionFor({line:l+1,column:c})
  if (!at?.source) return (f || '(anonymous)')+(url ? ' '+url.split('/').pop() : '')
  const text = lines.get(at.source) ?? (lines.set(at.source,(map.sourceContentFor(at.source,true) ?? '').split('\n')),lines.get(at.source))
  return at.source.split('/').slice(-2).join('/')+':'+at.line+' '+(text[at.line-1] ?? '').trim().slice(0,60)
}
const byId = new Map(nodes.map(n => [n.id,n])), up = new Map(), self = new Map(), all = new Map(), names = new Map(nodes.map(n => [n.id,title(n.callFrame)]))
for (const n of nodes) for (const c of n.children ?? []) up.set(c,n.id)
let total = 0, idle = 0
samples.forEach((id, k) => {
  const ms = timeDeltas[k]/1000, own = names.get(id)
  total += ms
  if (byId.get(id).callFrame.functionName === '(idle)') { idle += ms; return }
  self.set(own,(self.get(own) ?? 0)+ms)
  const seen = new Set()
  for (let n = id; n; n = up.get(n)) { const name = names.get(n); if (!seen.has(name)) { seen.add(name); all.set(name,(all.get(name) ?? 0)+ms) } }
})
const busy = total-idle, show = (title, map) => { console.log(`\n${title}`); for (const [name,ms] of [...map].sort((a,b) => b[1]-a[1]).slice(0,+most)) console.log((100*ms/busy).toFixed(1).padStart(6)+'%  '+(ms/total*1000/60).toFixed(2).padStart(6)+' ms a frame  '+name) }
console.log(`${total.toFixed(0)} ms, busy ${(100*busy/total).toFixed(0)}%`)
show('itself',self); show('with all it calls',all)
// The longest stretches without a rest, and what they went to.
const spells = []
let spell = null, at = 0
samples.forEach((id, k) => {
  const ms = timeDeltas[k]/1000, rest = ['(idle)','(program)'].includes(byId.get(id).callFrame.functionName)
  at += ms
  if (rest) { spell = null; return }
  if (!spell) spells.push(spell = {at,ms:0,of:new Map()})
  spell.ms += ms
  const seen = new Set()
  for (let n = id; n; n = up.get(n)) { const name = names.get(n); if (!seen.has(name)) { seen.add(name); spell.of.set(name,(spell.of.get(name) ?? 0)+ms) } }
})
console.log('\nlongest')
for (const s of spells.sort((a,b) => b.ms-a.ms).slice(0,4)) { console.log(`${s.ms.toFixed(1)} ms at ${s.at.toFixed(0)}`); for (const [name,ms] of [...s.of].sort((a,b) => b[1]-a[1]).slice(0,22)) console.log('   '+ms.toFixed(1).padStart(6)+'  '+name) }
