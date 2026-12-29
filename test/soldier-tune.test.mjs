// The tune of Vy and her brother (../src/soldier/sounds.js): the same notes for
// both but one, made of a few voices, and nothing for a name unknown.
import test from 'node:test'
import assert from 'node:assert/strict'
import {TUNE_LASTS,sounds} from '../src/soldier/sounds.js'
import {chapters} from '../src/soldier/story/chapters.js'

// Which notes are come to, against the first of them, in semitones; how many
// nodes it takes, and till when it lasts.
function notes(who, near = 1) {
  const made = {nodes:0,stop:0,loud:0,slid:[]}
  const param = (name = '') => ({setValueAtTime() {},exponentialRampToValueAtTime(v) { assert.ok(v > 0); if (name === 'pitch') made.slid.push(v); if (name === 'gain') made.loud = Math.max(made.loud,v) }})
  const node = name => { made.nodes++; return {frequency:param(name),gain:param(name === 'gain' ? 'gain' : ''),Q:{},connect(to) { return to },start() {},stop(t) { made.stop = Math.max(made.stop,t) }} }
  let first = true
  const bell = {currentTime:0,sampleRate:8000,createBuffer:() => ({getChannelData:() => new Float32Array(8),sampleRate:8000}),createBufferSource:() => node(),createBiquadFilter:() => node(),createGain:() => node('gain'),createOscillator() { const n = node(first ? 'pitch' : ''); first = false; return n }}
  sounds.tune(bell,{},who,near)
  return {...made,list:made.slid.map(f => Math.round(12*Math.log2(f/made.slid[0])))}
}

test('he whistles what she hums, with one note wrong by a semitone, always the same', () => {
  const vy = notes('vy'), ut = notes('ut')
  assert.equal(vy.list.length,12)
  const off = vy.list.flatMap((n,k) => ut.list[k] === n ? [] : [[k,ut.list[k]-n]])
  assert.deepEqual(off,[[9,-1]])
  assert.deepEqual(notes('ut').list,ut.list)
  assert.ok(vy.stop < 4.2 && vy.stop > 3 && vy.stop >= TUNE_LASTS)
  assert.ok(Math.max(vy.loud,ut.loud) < .1,'quiet')
  assert.ok(vy.nodes < 8 && ut.nodes < 45)
})
test('a name it does not know makes no sound', () => assert.equal(notes('ai').nodes,0))
test('where it stands in a chapter it is one of the two, on a beat of talk', () => {
  for (const c of chapters) for (const b of c.beats) if (b.tune) assert.ok(['vy','ut'].includes(b.tune) && b.kind === 'talk',c.number+' '+b.tune)
})
