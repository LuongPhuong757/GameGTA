import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hours,HOURS} from '../src/game/hours.js'
import {aerial} from '../src/render/aerial.js'
import {vapour} from '../src/render/clear.js'
import {SETTINGS} from '../src/game/input/menu.js'

const run=(clock,seconds,dt=1/60)=>{let at;for(let i=0;i<Math.round(seconds/dt);i++)at=clock.step(dt);return at}

test('day and night turn by themselves every ten minutes, slowly',()=>{
  assert.equal(HOURS.half,600)
  const state={night:false},clock=hours(state)
  assert.equal(run(clock,599),0)
  const half=run(clock,1+HOURS.turn/2)
  assert(state.night&&half>.4&&half<.6,'the sun is going down')
  assert.equal(run(clock,HOURS.turn),1)
  run(clock,HOURS.half)
  assert.equal(state.night,false,'and day comes again')
})

test('the switch turns it at once, both ways, and starts the ten minutes again',()=>{
  const state={night:false},clock=hours(state)
  run(clock,590)
  state.night=true
  assert.equal(run(clock,HOURS.key+.1),1)
  run(clock,590)
  assert.equal(state.night,true,'the full night is still ahead')
  state.night=false
  assert.equal(run(clock,HOURS.key+.1),0)
})

test('a restart shows the hour that is set, but does not break a slow turn',()=>{
  const state={night:false},clock=hours(state)
  state.night=true
  assert.equal(clock.reset(),1)
  const other={night:false},turning=hours(other)
  run(turning,600+HOURS.turn/2)
  const at=turning.reset()
  assert(at>.3&&at<.7)
})

test('the clear look is only for the cities that ask for it',()=>{
  const main=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
  assert.match(main,/clear:mapName!=='sunset',photo:mapName==='manhattan'\|\|mapName==='bay'\?'muted':mapName==='saigon'\}\)/)
  // Every use in the shared air stands behind its own define.
  const plain=aerial.replace(/#if(def CLEAR\b| defined\(CLEAR\))[\s\S]*?#endif/g,'')
  assert(!plain.includes('clearSky(')&&!plain.includes('clearAir('))
  const sky=SETTINGS.find(s=>s.do==='toggleNight')
  assert.equal(sky.show({clear:true,night:false}).value,'Day')
  assert.equal(sky.show({clear:true,night:true}).value,'Night')
})

test('the clouds repeat without a seam',()=>{
  const n=64,{data}=vapour(n).image
  let across=0,within=0
  for(let y=0;y<n;y++){
    across+=Math.abs(data[2*(y*n)+1]-data[2*(y*n+n-1)+1])
    within+=Math.abs(data[2*(y*n+20)+1]-data[2*(y*n+21)+1])
  }
  assert(across<within*2.5+n,'the edge is no rougher than the middle')
})
