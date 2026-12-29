// An earlier quiet music for films and talk, now out of use (data/music has what is played): written
// here, note by note, and played by sums. Twelve bars of four seconds, a loop.
//
//   node tools/music/calm.mjs     -> data/voices/nhac-<hash>.bin (an MP3)
//
// It lies under speech: a soft piano with wide gaps, strings that come and go,
// and little above 2 kHz, where words are told apart.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'

const RATE = 48000, BAR = 4, BARS = 12, LONG = BAR*BARS, EDGE = .5, N = LONG*RATE
const hz = midi => 440*2**((midi-69)/12)
let seed = 7
const chance = () => (seed = seed*16807%2147483647)/2147483647
// Dry and to the room, left and right.
const dry = [new Float64Array(N),new Float64Array(N)], room = new Float64Array(N)
const put = (i, l, r, wet) => { i = (i%N+N)%N; dry[0][i] += l; dry[1][i] += r; room[i] += (l+r)*wet }

// A felt piano: few partials, the high ones gone at once.
function key(midi, at, force = .5, pan = 0) {
  const f = hz(midi), long = Math.min(7,3.2+(72-midi)*.09), n = Math.floor(long*RATE), from = Math.round(at*RATE), l = Math.cos((pan+1)*Math.PI/4), r = Math.sin((pan+1)*Math.PI/4)
  const parts = [[1,1,1],[2,.34,.62],[3,.13,.42],[4,.05,.3],[5,.02,.2]].filter(([k]) => k*f < 3200).map(([k,a,d]) => ({w:2*Math.PI*f*k*(1+.0003*k*k),a:a*force**(1+k*.15),d:long*d*.36,p:chance()*6.28}))
  for (let i = 0; i < n; i++) {
    const t = i/RATE, rise = 1-Math.exp(-t/.006), end = Math.min(1,(long-t)/.4)
    let v = 0
    for (const p of parts) v += p.a*Math.exp(-t/p.d)*Math.sin(p.w*t+p.p)
    v *= rise*end*.16
    put(from+i,v*l,v*r,.5)
  }
}
// Strings: each note three bowed a hair apart, slow to come and to go.
function bow(midi, at, long, level) {
  const f = hz(midi), n = Math.floor((long+2.4)*RATE), from = Math.round((at-.6)*RATE)
  for (const [cents,pan] of [[-5,-.6],[0,0],[6,.6]]) {
    const w = 2*Math.PI*f*2**(cents/1200), l = Math.cos((pan+1)*Math.PI/4), r = Math.sin((pan+1)*Math.PI/4), p = chance()*6.28, slow = 4.6+chance()*.7
    for (let i = 0; i < n; i++) {
      const t = i/RATE, a = Math.sin(Math.PI/2*Math.min(1,t/1.7))**2*Math.sin(Math.PI/2*Math.min(1,Math.max(0,(long+2.4-t)/2.2)))**2, ph = w*t+p+.05*Math.sin(slow*t)
      const v = level*a*(Math.sin(ph)+.30*Math.sin(2*ph)+.11*Math.sin(3*ph)+.04*Math.sin(4*ph))
      put(from+i,v*l,v*r,.4)
    }
  }
}
// [bass, the strings' notes, the piano's: [beat, note, force]]
const A = [
  [45,[57,60,64],[[0,69,.5],[1.5,64,.34],[2.5,71,.42]]],
  [41,[57,60,65],[[0,72,.5],[2,69,.36],[3,64,.3]]],
  [48,[55,60,64],[[.5,67,.44],[2,64,.34],[3,62,.32]]],
  [43,[55,59,62],[[0,64,.4],[2.5,62,.32]]],
  [45,[57,60,64],[[0,69,.5],[1.5,72,.4],[2.5,71,.42]]],
  [41,[57,60,65],[[0,76,.46],[2,72,.38],[3,69,.32]]],
  [38,[57,62,65],[[.5,74,.42],[2,69,.34],[3,65,.3]]],
  [40,[56,59,64],[[0,71,.44],[2,68,.32]]],
  [41,[57,60,64],[[0,72,.48],[1.5,71,.34],[2.5,67,.36]]],
  [43,[55,59,62],[[0,74,.46],[2,71,.36],[3,67,.3]]],
  [45,[57,60,64],[[0,72,.44],[2,64,.32]]],
  [40,[55,59,62],[[.5,67,.34],[2.5,64,.28]]]]
for (const [k,[bass,chord,tune]] of A.entries()) {
  const at = k*BAR
  bow(bass,at,BAR,.020)
  for (const [i,m] of chord.entries()) bow(m,at+i*.08,BAR,[.013,.011,.010][i])
  key(bass+12,at,.34,-.25)
  key(chord[1],at+1,.2,-.1)
  for (const [beat,m,force] of tune) key(m,at+beat+(chance()-.5)*.03,force,.2)
}
// A room of eight delays, gone round twice, so that its tail runs into the loop's beginning.
const lines = [1687,2053,2389,2791,3191,3571,4001,4447].map(n => ({b:new Float64Array(n),i:0,low:0})), wet = [new Float64Array(N),new Float64Array(N)]
for (let i = 0; i < 2*N; i++) {
  const out = lines.map(l => l.b[l.i]), sum = out.reduce((a,b) => a+b)/4
  for (const [k,l] of lines.entries()) { l.low += .32*((out[k]-sum)-l.low); l.b[l.i] = room[i%N]*.25+l.low*.90; l.i = (l.i+1)%l.b.length }
  if (i >= N) { wet[0][i-N] = out[0]+out[2]+out[4]+out[6]; wet[1][i-N] = out[1]+out[3]+out[5]+out[7] }
}
let peak = 0
for (const k of [0,1]) for (let i = 0; i < N; i++) { dry[k][i] += .55*wet[k][i]; peak = Math.max(peak,Math.abs(dry[k][i])) }
// Half a second of the loop's other end on either side: no coder's gap is heard.
const all = Math.round((LONG+2*EDGE)*RATE), pcm = Buffer.alloc(all*4)
for (let i = 0; i < all; i++) for (const k of [0,1]) pcm.writeInt16LE(Math.round(dry[k][((i-EDGE*RATE)%N+N)%N]/peak*.8*32767),i*4+k*2)
const dir = mkdtempSync(tmpdir()+'/nhac-')
writeFileSync(dir+'/a.pcm',pcm)
execFileSync('ffmpeg',['-loglevel','error','-f','s16le','-ar',''+RATE,'-ac','2','-i',dir+'/a.pcm','-af','lowpass=f=4200','-c:a','libmp3lame','-b:a','96k','-map_metadata','-1','-id3v2_version','0',dir+'/a.mp3'])
const bytes = readFileSync(dir+'/a.mp3'), name = 'nhac-'+createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.bin'
writeFileSync(new URL('../../data/voices/'+name,import.meta.url),bytes)
console.log(name,bytes.length,'peak',peak.toFixed(3),dir)
