// What the soldier's page says of itself and of the city: its own name, the
// story's places and none of New York's, and on the play screen only what he
// has a use for.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {around,places,ways} from '../src/game/routes/places/chim-cat.js'
import * as island from '../src/game/routes/places/manhattan.js'
import {placesOf} from '../src/game/routes/ground.js'
import {district} from '../src/game/routes/hud.js'
import {SITES} from '../src/soldier/posts.js'
import {SQUARE} from '../src/soldier/story/avenue.js'
import {HQ} from '../src/soldier/story/headquarters.js'
import {PORT} from '../src/soldier/story/marina.js'
import {TOWER} from '../src/soldier/story/eiffel.js'
import {kyoto,HILLS as TEMPLE} from '../src/soldier/story/kyoto.js'
import {HILLS as CANALS} from '../src/soldier/story/venice.js'
import {VAC,YARD} from '../src/soldier/story/castle.js'
import {PLACE} from '../src/coast/isle/layout.js'

const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8')
const at = (x, z, wet = false) => district(around,x,z,wet)

test('the soldier reads the story\'s names, the swinger the city\'s', async () => {
  assert.equal((await placesOf('manhattan',true)).places,places)
  assert.equal((await placesOf('manhattan')).places,island.places)
  assert.equal((await placesOf('manhattan',true)).ways,ways)
  assert.notEqual((await placesOf('saigon',true)).places,places)
  for (const [name,x,z,kind,rank] of [...places,...around]) {
    assert.ok(name.length <= 24 && Number.isFinite(x+z) && ['area','water','park','sight'].includes(kind) && [1,2,3].includes(rank),name)
    assert.doesNotMatch(name,/River|Park\b|Side|Town|Village|Square|Building|Bridge|Hudson|Manhattan|Street|Avenue/,name)
  }
  assert.match(read('src/game/routes.js'),/hud\(ground,north,ctx\.low,!!ctx\.deserted\)/)
  assert.match(read('src/main.js'),/told:!!ctx\.deserted/)
})

test('each place is where the story has it', () => {
  for (const s of [...SITES.filter(s => 'abc'.includes(s.id)),SQUARE,HQ,PORT]) assert.equal(at(s.x,s.z),s.name)
  assert.equal(at(TOWER.x,TOWER.z),'Tháp Eiffel')
  assert.equal(at(PLACE.x,PLACE.z),PLACE.name)
  assert.equal(at(VAC.first[0],VAC.first[1]),'Làng Thụy Sĩ')
  assert.equal(at(YARD.at[0],YARD.at[1]),'Lâu đài')
  const middle = ([x0,z0,x1,z1]) => [(x0+x1)/2,(z0+z1)/2]
  assert.equal(at(...middle(TEMPLE[0])),'Khu Kyoto')
  assert.equal(at(...kyoto(232,190).slice(0,2)),'Khu Kyoto')
  assert.equal(at(...middle(CANALS[0])),'Khu Venice')
  // Elsewhere in the streets there is no name; over water there always is.
  for (const p of [[1200,300],[-2600,200],[5200,900]]) assert.equal(at(...p),'')
  assert.equal(at(2000,-2500,true),'Sông')
  assert.equal(at(-4000,-1900,true),'Cửa sông')
  // The old game's districts reach as far as they did.
  assert.equal(district(island.places,4167,-1311),'Upper West Side')
})

test('the page is called by the game it opens with, and the old game keeps its name', () => {
  const page = read('index.html'), config = read('vite.config.js'), main = read('src/main.js')
  assert.match(page,/<title>Chim Cắt<\/title>/)
  assert.match(page,/<h1 id="dawn-title">Chim Cắt<\/h1>/)
  assert.match(config,/name:'Chim Cắt'/)
  assert.match(config,/name:site\.name,short_name:site\.name/)
  // A link's preview carries no address but this copy's own, if it has one.
  assert.match(config,/home:process\.env\.SITE_ORIGIN\?\?''/)
  assert.match(config,/if\(!site\.home\)return/)
  assert.match(main,/if\(!fighting\)document\.title=.*'swingverse'/)
  // Its name is whole from the start: with the letters it needs.
  assert.match(read('src/screen.css'),/barlow-condensed\/vietnamese-800-italic/)
  const say = page.match(/<script>\n([\s\S]+?)<\/script>/)[1]
  const run = (search, city) => {
    const title = {textContent:'Chim Cắt'}, document = {title:'Chim Cắt',getElementById:id => id === 'dawn-title' ? title : {dataset:{}}}
    new Function('document','location','localStorage','setTimeout',say)(document,{search},{getItem:() => city},() => {})
    assert.equal(document.title,title.textContent)
    return document.title
  }
  assert.equal(run('',null),'Chim Cắt')
  assert.equal(run('?chapter=3&phong=ABCD','manhattan'),'Chim Cắt')
  assert.equal(run('?classic',null),'swingverse')
  assert.equal(run('','sunset'),'swingverse')
})

test('the play screen holds only what he has a use for', () => {
  const css = read('src/ordnance/hud.css'), gear = read('src/ordnance/index.js'), radio = read('src/radio/index.js')
  assert.match(css,/\.gear button\.none:not\(\.on\):not\(\.dagger\)\{display:none!important\}/)
  // The hint about TNT waits until a duel is over, unless the task is to blow something up.
  assert.match(gear,/gear\.mark = battle\.duel && story\?\.beat\?\.kind !== 'break' \? null : /)
  assert.match(radio,/classList\.toggle\('stowed',aside && !on\)/)
  assert.match(read('src/radio/radio.css'),/\.ink-radio\.stowed \.radio-bar \{visibility:hidden\}/)
  // The credit stays.
  assert.match(read('index.html'),/<a id="made-with" class="renderboy" href="https:\/\/renderboy\.dev\/\?ref=swingverse"/)
})
